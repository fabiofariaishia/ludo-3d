import { expect, it } from 'vitest';
import type { Efeitos } from '../../src/efeitos/tipos';
import { criarPartida } from '../../src/engine/motor';
import type { EstadoJogo, Evento, Jogada } from '../../src/engine/tipos';
import { Partida } from '../../src/partida/partida';
import type { Cena } from '../../src/scene/cena';
import type { Hud } from '../../src/partida/hud';
import { CORES, type Participante } from '../../src/shared/config';
import { gerador, MESAS, OPCOES } from './comparador';
import { legaisO, novoO, passoO } from './oraculo';

/** Partida.jogar com tela falsa: pessoas e robôs juntos, conferidos lance a lance pelo oráculo. */
it('a condução da partida segue o oráculo para pessoas e robôs', { timeout: 120000 }, async () => {
  let escolhasHumanas = 0;
  let automaticas = 0;
  let lances = 0;
  let n = 0;
  for (const modo of ['classico', 'rapido'] as const)
    for (const opcoes of OPCOES)
      for (const mesa of MESAS) {
        const r = gerador(++n);
        const niveis = ['facil', 'medio', 'dificil'] as const;
        const gente: Participante[] = mesa.map((i, k) => k % 2 === 0
          ? { cor: CORES[i]!, nome: `P${i}`, avatar: '', tipo: 'humano' }
          : { cor: CORES[i]!, nome: `R${i}`, avatar: '', tipo: 'maquina', nivel: niveis[n % 3]! });
        let o = novoO(mesa, modo === 'rapido', opcoes, mesa[0]!);
        let dado = 0;
        let legais: number[] = [];
        let perguntou = false;
        let denovo = false;
        let venceu = '';
        const cena = {
          levarDado: async (cor: string) => expect(cor).toBe(CORES[o.vez]),
          esperar: async () => {},
          rolarDado: async (v: number) => {
            lances++;
            dado = v;
            legais = legaisO(o, v);
            perguntou = false;
            if (!legais.length) o = passoO(o, v, null).estado;
          },
          destacar: (_: string, j: Jogada[]) => {
            perguntou = true;
            escolhasHumanas++;
            expect(j.map((x) => x.peao)).toEqual(legais);
            queueMicrotask(() => partida.tocar(0, 0));
          },
          escolherNoPonto: (_x: number, _y: number, _c: string, j: Jogada[]) => ({ jogada: j[Math.floor(r() * j.length)]! }),
          duracaoDoDado: 850,
          comemorar: async (cor: string) => expect(cor).toBe(CORES[o.vencedor!]),
          vistaPadrao: async () => {},
          tocouNoDado: () => true,
          apagarDestaques: () => {},
          animarJogada: async (eventos: Evento[], estado: EstadoJogo) => {
            const moveu = eventos.find((e) => e.tipo === 'moveu') as Extract<Evento, { tipo: 'moveu' }>;
            expect(legais).toContain(moveu.peao);
            const humano = gente.find((g) => g.cor === CORES[o.vez])!.tipo === 'humano';
            const origens = new Set(legais.map((i) => o.pos[o.vez]![i])).size;
            expect(perguntou).toBe(humano && origens > 1);
            if (humano && !perguntou) automaticas++;
            const passo = passoO(o, dado, moveu.peao);
            denovo = passo.estado.vencedor === null && passo.estado.vez === o.vez;
            expect(eventos.some((e) => e.tipo === 'jogaDeNovo')).toBe(denovo);
            o = passo.estado;
            expect(estado.jogadores.map((j) => j.peoes)).toEqual(mesa.map((a) => o.pos[a]));
          },
        };
        const hud = {
          botaoDado: { disabled: true },
          atualizar: () => {},
          dado: () => {},
          mensagem: (t: string) => {
            if (t.endsWith('toque no dado')) queueMicrotask(() => partida.lancar());
            if (t.includes('sem jogada')) expect(t.includes('lança de novo')).toBe(dado === 6);
          },
        };
        const efeitos = { evento: () => {}, passo: () => {}, toque: () => {}, suaVez: () => {} };
        const estado = criarPartida(mesa.map((i) => CORES[i]!), { modo, ...opcoes }, n * 31);
        const partida: Partida = new Partida(estado, gente, cena as unknown as Cena, hud as unknown as Hud, efeitos as unknown as Efeitos, () => {}, (v) => (venceu = v.cor));
        await partida.jogar();
        expect(venceu).toBe(CORES[o.vencedor!]);
      }
  console.log(`condução: ${n} partidas, ${lances} lançamentos, ${escolhasHumanas} escolhas de pessoa, ${automaticas} jogadas automáticas de pessoa`);
});
