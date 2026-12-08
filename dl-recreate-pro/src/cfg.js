// Copy and switches. The video is rebuilt 1:1 in structure, timing, effects and typography treatment;
// the character comes from the two sheets in the project root (assets/char_a.png, assets/char_b.png).
export const CFG = {
  // names (owner's replacement copy)
  name: '不稳定发电机', nameEn: 'GENERATOR', title: '旗天使', slogan: ['失控——', '撕碎一切!'],
  vertical: 'GENERATOR',            // 0.07-0.93 s, right edge, rotated 90deg clockwise
  ghost: 'generator',               // 6.6-9.6 s, top, faint lilac
  tag: 'VTYPE',
  // game branding that stays
  logoZh: '虚环', logoEn: 'VIRTUAL CIRCLE',
  pill: '虚环「满月回」测试火热招募中',
  headline: '组建你的战斗偶像天团',
  bigType: ['VIRTUAL', 'CIRCLE'],
  // palette: the "unstable generator" colours (from the character sheets) on the source film's style.
  // The legacy key names are kept so older references still resolve, but they now point at the generator palette.
  C: {
    bgTop: '#150C2C', bgMid: '#2D1F63', bgLow: '#5B3FB0', bgBot: '#CBBDEA',
    plum: '#FF38B0', white: '#FEFDFE',
    yellow: '#FF63CB', yellow2: '#FF9AE0', cyan: '#5BEBED', cyan2: '#A7F6F7',
    lilacBlue: '#5E3EC4', lilacLight: '#8D6BFF', lilacDark: '#3C2B8F',
    navy: '#120A24', magenta: '#FF38B0', hotPink: '#B8187E', pink: '#FF38B0', pink2: '#E01FA0',
    orange: '#FF63CB', amber: '#8D6BFF', brass: '#D7CCDF', copper: '#FF38B0',
  },
};
// The generator palette (sampled from assets/char_a.png and the pro rig): obsidian + silver + violet + neon magenta, ice-cyan only as an accent edge.
export const PAL = {
  ink: '#120A24', obsidian: '#1C1535', plum: '#2B1F4A',
  violetDeep: '#3C2B8F', violet: '#5E3EC4', violetBright: '#8D6BFF',
  magentaDeep: '#B8187E', magenta: '#FF38B0', magentaHot: '#FF63CB',
  cyan: '#5BEBED', cyanDeep: '#18C4DC',
  silver: '#D7CCDF', pearl: '#EDE9FC', white: '#FFFFFF',
};
