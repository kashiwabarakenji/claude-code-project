/** 画面に出る全テキスト。フォントのサブセット選択にも使うので、文言は必ずここに書く。 */
export const TEXT = {
  title: 'オイラーの多面体定理',
  formula: 'V − E + F = 2',
  rows: [
    {symbol: 'V', label: '頂点'},
    {symbol: 'E', label: '辺'},
    {symbol: 'F', label: '面'},
  ],
  cubeSum: '8 − 12 + 6',
  dualTitle: '双対多面体',
  dualLead: '双対関係：',
  dualVF: ['V', ' と ', 'F'],
  dualTail: ' が入れ替わる',
  dualSum: '6 − 12 + 8',
  equalsTwo: '= 2',
  equals: '=',
  cube: '立方体',
  octahedron: '正八面体',
  arrow: '↔',
  digits: '0123456789',
} as const;
