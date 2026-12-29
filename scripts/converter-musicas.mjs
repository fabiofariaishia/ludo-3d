/**
 * Converte as faixas originais (todas CC0) para public/musicas em Ogg Opus:
 *   node scripts/converter-musicas.mjs <pasta com os originais> [nome…]
 * As páginas de origem estão em public/musicas/CREDITOS.md. Volume igualado em -16 LUFS
 * (medido pelo loudnorm, aplicado como ganho fixo para não mexer na emenda da repetição).
 * Exige ffmpeg com libopus.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALVO = -16;
/**
 * `kbps`: menor nas mais longas, para caber em cerca de 1,5 MB.
 * `emenda`: só em quem termina em fade (no Sossego, o corte cai num múltiplo do compasso de 5,15 s).
 * Corta em `fim` segundos e mistura os últimos `cruza`
 * segundos com o começo, para a repetição não passar por silêncio.
 */
const FAIXAS = {
  fogueira: { origem: 'small-fire.wav', kbps: 96 },
  violao: { origem: 'etirwer.ogg', kbps: 96, emenda: { fim: 122, cruza: 3 } },
  sossego: { origem: 'relax-background.ogg', kbps: 96, emenda: { fim: 58.61, cruza: 2 } },
  neve: { origem: 'z4/x/Snow Theme/BGM_Snow_Theme_Loop.ogg', kbps: 96 },
  caixinha: { origem: 'z7/x/musicbox2_cute_tune.ogg', kbps: 80 },
  polca: { origem: 'z7/x/musicbox4_happy_polka.ogg', kbps: 72 },
  infancia: { origem: 'z8/x/Calm2 - Childhood Friends.ogg', kbps: 96 },
  paz: { origem: 'z8/x/Calm3 - Peaceful Days.ogg', kbps: 96 },
  areia: { origem: 'z8/x/Calm4 - Sand Castles.ogg', kbps: 96 },
  verao: { origem: 'z8/x/Calm5 - Summer Memories.ogg', kbps: 96 },
  inocencia: { origem: 'z8/x/Calm6 - Innocence.ogg', kbps: 96 },
};

const [pasta, ...pedidas] = process.argv.slice(2);
if (!pasta) throw new Error('uso: node scripts/converter-musicas.mjs <pasta com os originais> [nome…]');
const saida = fileURLToPath(new URL('../public/musicas/', import.meta.url));
mkdirSync(saida, { recursive: true });

/** Volume integrado (LUFS) medido pelo loudnorm. */
function medir(arquivo) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', arquivo, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  return Number(JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1)).input_i);
}

let total = 0;
for (const [nome, { origem, kbps, emenda }] of Object.entries(FAIXAS)) {
  const destino = join(saida, `${nome}.ogg`);
  if (!pedidas.length || pedidas.includes(nome)) {
    const entrada = join(pasta, origem);
    const volume = `volume=${(ALVO - medir(entrada)).toFixed(2)}dB,alimiter=limit=0.84:level=false:latency=true`;
    // 4 ms em cada ponta: inaudível, e a emenda da repetição não estala
    const pontas = 'afade=t=in:d=0.004,areverse,afade=t=in:d=0.004,areverse';
    // o `acrossfade` sai vazio no ffmpeg 7.1 quando as duas pontas vêm do mesmo arquivo: faz-se à mão
    const sobe = (e) => `afade=t=in:d=${e.cruza}:curve=qsin`;
    const desce = (e) => `afade=t=out:st=${(e.fim - 2 * e.cruza).toFixed(3)}:d=${e.cruza}:curve=qsin`;
    const grafo = emenda
      ? `[0:a]atrim=${emenda.cruza}:${emenda.fim},asetpts=PTS-STARTPTS,${desce(emenda)}[corpo];` +
        `[0:a]atrim=0:${emenda.cruza},${sobe(emenda)},adelay=${Math.round((emenda.fim - 2 * emenda.cruza) * 1000)}:all=1[cabeca];` +
        `[corpo][cabeca]amix=inputs=2:duration=first:normalize=0,${volume},${pontas}[s]`
      : `[0:a]${volume},${pontas}[s]`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', entrada, '-filter_complex', grafo, '-map', '[s]',
      '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', `${kbps}k`, '-vbr', 'constrained', '-ar', '48000', destino], { stdio: 'inherit' });
    console.log(`${nome}.ogg  ${medir(destino).toFixed(1)} LUFS  ${(statSync(destino).size / 1e6).toFixed(2)} MB`);
  }
  total += statSync(destino).size;
}
console.log(`total: ${(total / 1e6).toFixed(2)} MB`);
