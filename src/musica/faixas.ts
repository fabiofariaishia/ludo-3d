/**
 * Lista única das faixas: telas, tocador e créditos saem daqui.
 * Para incluir ou tirar uma: edite esta lista, o arquivo em public/musicas (ver
 * scripts/converter-musicas.mjs) e public/musicas/CREDITOS.md.
 */
export interface Faixa {
  /** Guardado nos ajustes; é também o nome do arquivo (`<id>.ogg`). */
  id: string;
  /** Nome na tela. */
  nome: string;
  titulo: string;
  autor: string;
  pagina: string;
}

const faixa = (id: string, nome: string, titulo: string, autor: string, pagina: string): Faixa =>
  ({ id, nome, titulo, autor, pagina: `https://opengameart.org/${pagina}` });

export const FAIXAS: readonly Faixa[] = [
  faixa('fogueira', 'Fogueira', 'A Small Fire Will Do', 'Trex0n', 'content/a-small-fire-will-do-calming-loop'),
  faixa('violao', 'Violão', 'Etirwer', 'Kistol', 'content/etirwer'),
  faixa('sossego', 'Sossego', 'Relax Background 1', 'joaquinton', 'content/relaxbackground1'),
  faixa('neve', 'Neve', 'Snow Theme', 'Cleyton Kauffman', 'content/snow-theme'),
  faixa('caixinha', 'Caixinha de música', 'Cute Tune', 'Aureolus_Omicron', 'node/136996'),
  faixa('polca', 'Polca alegre', 'Happy Polka', 'Aureolus_Omicron', 'node/136996'),
  faixa('infancia', 'Amigos de infância', 'Childhood Friends', 'Juhani Junkala', 'node/73693'),
  faixa('paz', 'Dias de paz', 'Peaceful Days', 'Juhani Junkala', 'node/73693'),
  faixa('areia', 'Castelos de areia', 'Sand Castles', 'Juhani Junkala', 'node/73693'),
  faixa('verao', 'Lembranças de verão', 'Summer Memories', 'Juhani Junkala', 'node/73693'),
  faixa('inocencia', 'Inocência', 'Innocence', 'Juhani Junkala', 'node/73693'),
];

/** Escolha especial: todas, em ordem embaralhada. */
export const VARIAR = 'variar';

export const arquivoDaFaixa = (id: string): string => `musicas/${id}.ogg`;
