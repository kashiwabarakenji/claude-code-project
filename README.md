# claude-code-project

大学生向けの、多面体の解説動画です。[Remotion](https://www.remotion.dev/) で作っています。

## 動画

| | 題名 | 長さ |
|---|---|---|
| 1 | [オイラーの多面体定理と双対（30秒、音声なし）](out/polyhedron.mp4) | 0:30 |
| 2 | [正多面体はなぜ5種類だけなのか](out/platonic_solids.mp4) | 2:24 |
| 3 | [角を切ると何になる？](out/truncation.mp4) | 1:41 |
| 4 | [オイラーの多面体定理の証明](out/euler_proof.mp4) | 1:36 |
| 5 | [不足角の合計は720°](out/angular_deficit.mp4) | 1:37 |
| 6 | [穴のある多面体](out/holed_polyhedra.mp4) | 1:26 |
| 7 | [立方体の展開図](out/cube_nets.mp4) | 1:14 |
| 8 | [黄金比と正二十面体](out/golden_icosahedron.mp4) | 1:16 |
| 9 | [角すいの体積はなぜ1/3なのか](out/pyramid_volume.mp4) | 1:37 |
| 10 | [多面体で学ぶ 組み合わせ論入門](out/combinatorics.mp4) | 3:02 |
| 11 | [立方体の回転と4文字の並べ替え](out/cube_rotations.mp4) | 1:28 |
| 12 | [サッカーボールの五角形はなぜ12枚？](out/fullerene.mp4) | 1:23 |
| 13 | [4次元の「正多面体」は6種類](out/polychora.mp4) | 1:28 |
| 14 | [空間をすき間なく埋める立体](out/space_filling.mp4) | 1:22 |
| 15 | [曲がる多面体はあるのか](out/rigidity.mp4) | 1:24 |
| 16 | [箱の表面の最短経路](out/shortest_path.mp4) | 1:30 |
| 17 | [頂点をたどって最適解へ（線形計画法）](out/simplex_method.mp4) | 1:25 |
| 18 | [格子点を数えて体積を知る](out/lattice_points.mp4) | 1:27 |
| 19 | [大円のグラフは3色で塗れるか（未解決問題の紹介）](out/great_circles.mp4) | 2:29 |
| 20 | [立方体に、同じ大きさの立方体を通せるか](out/rupert.mp4) | 1:32 |
| 21 | [7つの面が、すべて隣り合う多面体](out/seven_faces.mp4) | 1:30 |
| 22 | [並べ替えがつくる多面体](out/permutohedron.mp4) | 1:35 |
| 23 | [3枚の鏡で多面体をつくる](out/kaleidoscope.mp4) | 1:35 |
| 24 | [正三角形だけの凸多面体は8種類](out/deltahedra.mp4) | 1:37 |
| 25 | [面の向きと面積だけで、形が決まる](out/minkowski.mp4) | 1:30 |
| 26 | [同じ体積なら、切って組み替えられるか](out/dehn_invariant.mp4) | 1:52 |
| 27 | [平面の点を持ち上げると見える、最適な三角形分割](out/delaunay.mp4) | 1:29 |

## 動かし方

```sh
npm install
npm test                    # 幾何の計算のテスト
npm run render:rotations    # 動画を 1 本書き出す（名前は package.json を参照）
```

## 音声

ナレーション：Open JTalk / HTS Voice “Mei” © Nagoya Institute of Technology（[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）
