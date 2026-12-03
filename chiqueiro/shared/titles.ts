// Títulos da Guilda dos Ofícios: vêm só do total de abates (já salvo), sem bônus de poder.
export const TITLES: { kills: number; name: string }[] = [
  { kills: 0, name: 'Leitão Aprendiz' },
  { kills: 50, name: 'Focinho Valente' },
  { kills: 200, name: 'Caçador do Brejo' },
  { kills: 600, name: 'Terror das Minas' },
  { kills: 1500, name: 'Algoz de Javalis' },
  { kills: 4000, name: 'Lenda do Chiqueiro' },
  { kills: 10000, name: 'Mito Imortal do Chiqueiro' },
];

export const titleFor = (kills: number) => TITLES.filter((t) => kills >= t.kills).at(-1)!;
