import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const MAX_HTML = 200_000;

function buscarNavegador() {
  const local = process.env.LOCALAPPDATA || '';
  const pf = process.env.ProgramFiles || '';
  const pf86 = process.env['ProgramFiles(x86)'] || '';
  const candidatos = [
    path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
  ];
  return candidatos.find((p) => p && fs.existsSync(p)) || null;
}

function htmlConImpresion(html) {
  const script = `<script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
    window.onafterprint = function () {
      setTimeout(function () { window.close(); }, 200);
    };
  </script>`;
  if (html.includes('</body>')) return html.replace('</body>', `${script}</body>`);
  return `${html}${script}`;
}

function powershell(script) {
  return execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { encoding: 'utf8', windowsHide: true, timeout: 12000 }
  ).trim();
}

/** Si la impresora está apagada o con falla, no se manda el trabajo. */
function asegurarImpresoraLista() {
  let estado = 'OK';
  try {
    estado = powershell(`
      $p = Get-CimInstance Win32_Printer | Where-Object { $_.Default -eq $true } | Select-Object -First 1
      if (-not $p) { 'NO_PRINTER'; exit 0 }
      $st = [int64]$p.PrinterState
      if ($p.WorkOffline -or $p.PrinterStatus -eq 7 -or (($st -band 0x80) -ne 0)) { 'OFFLINE'; exit 0 }
      if ((($st -band 0x10) -ne 0) -or (($st -band 0x40) -ne 0) -or $p.DetectedErrorState -eq 4) { 'PAPER'; exit 0 }
      if ((($st -band 0x8) -ne 0) -or $p.DetectedErrorState -eq 8) { 'JAM'; exit 0 }
      if ((($st -band 0x2) -ne 0) -or $p.DetectedErrorState -eq 9) { 'ERROR'; exit 0 }
      'OK'
    `);
    estado = estado.split(/\r?\n/).pop().trim();
  } catch {
    estado = 'OK';
  }
  if (estado === 'NO_PRINTER') throw new Error('No hay una impresora predeterminada en Windows');
  if (estado === 'OFFLINE') throw new Error('La impresora está apagada o sin conexión. El ticket no se envió.');
  if (estado === 'PAPER') throw new Error('La impresora está sin papel. El ticket no se envió.');
  if (estado === 'JAM') throw new Error('La impresora tiene el papel atorado. El ticket no se envió.');
  if (estado === 'ERROR') throw new Error('La impresora no está lista. El ticket no se envió.');
}

/** Borra de la cola los trabajos que quedaron trabados (apagada, sin papel, error). */
function descartarColaTrabada() {
  const script = `
    $p = Get-CimInstance Win32_Printer | Where-Object { $_.Default -eq $true } | Select-Object -First 1
    if (-not $p) { exit 0 }
    $jobs = @(Get-PrintJob -PrinterName $p.Name -ErrorAction SilentlyContinue)
    foreach ($j in $jobs) {
      $st = [string]$j.JobStatus
      $impresoraCaida = $p.WorkOffline -or $p.PrinterStatus -eq 7
      if ($impresoraCaida -or $st -match 'Error|Paper|Offline|Intervention|Blocked|Paused|Out') {
        Remove-PrintJob -PrinterName $p.Name -ID $j.ID -ErrorAction SilentlyContinue
      }
    }
  `;
  try {
    powershell(script);
  } catch {
    /* si no se puede leer la cola, no se bloquea la venta */
  }
}

/**
 * Manda el ticket a la impresora predeterminada de esta PC, sin el cuadro del navegador.
 * Si la impresora no puede imprimir, el trabajo no queda en la cola.
 */
export function imprimirTicketSilencioso(html) {
  const contenido = String(html || '');
  if (!contenido.trim()) throw new Error('No hay ticket para imprimir');
  if (contenido.length > MAX_HTML) throw new Error('El ticket es demasiado grande');
  asegurarImpresoraLista();

  const navegador = buscarNavegador();
  if (!navegador) {
    throw new Error('No se encontró Chrome ni Edge en esta PC para imprimir el ticket');
  }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stock-ticket-'));
  const archivo = path.join(dir, 'ticket.html');
  fs.writeFileSync(archivo, htmlConImpresion(contenido), 'utf8');
  const perfil = path.join(dir, 'perfil');

  const child = spawn(
    navegador,
    [
      `--user-data-dir=${perfil}`,
      '--kiosk-printing',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-session-crashed-bubble',
      `--app=${pathToFileURL(archivo).href}`
    ],
    { detached: true, stdio: 'ignore', windowsHide: true }
  );
  child.unref();

  setTimeout(() => {
    descartarColaTrabada();
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }, 8000);

  return { ok: true };
}
