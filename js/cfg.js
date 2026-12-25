// 調整値はここにまとめる（1単位 = 14cm）
export const VERSION='2026-12-25g';
export const CFG={
  furDensity:5.2,      // 毛の細かさ
  combBack:3,          // なでた毛が もどるまでの秒数
  quality:[{shells:7,neko:3,dpr:1},{shells:10,neko:4,dpr:1.3},{shells:13,neko:5,dpr:1.6},{shells:16,neko:7,dpr:2}], // 重いときは左へ下げる
  sneak:3.7,run:10.5,  // しのび足・走る速さ（1秒に進む長さ）
  runAt:.72,           // スティックを これより倒すと走る
  bite:.56,            // ひとくちの秒数（1つの食べ物は 8くち）
  mess:.17,lick:.62,   // ひとくちで つく よごれ、1秒で なめとれる量（1で まんぱい）
  happyBite:.15,happyDown:.16, // うれしさ。0.78 をこえると しっぽが物に当たる
  work:[5.5,9.5],      // 飼い主が 作業を続ける秒数
  sign:1.35,turn:.5,look:[1.5,2.2], // 合図、ふりむき、見る の秒数
  fov:33,range:24,     // 飼い主の見える はば（片側の角度）と 遠さ
  stepNoise:.062,knockNoise:.42,landNoise:.20,pushNoise:.10,alertDown:.17, // 音の大きさ。たまって 1 をこえると ふりむく
  neko:{bed:[-2.2,5.7],first:9,nap:[17,26],awake:42,wake:9, // ねどこ、はじめに ねる秒数、ひるね、おきている秒数、物音で 目がさめる強さ
    walk:3.1,run:8.6,cool:9,mugWait:16,stalk:3.7,wiggle:1.55,meow:[.26,.38,.55],lick:1.9,scare:.62}, // 速さ、いたずらの間、ねらう時間、鳴き声の大きさ、なめる秒数、しっぽに とびつかれた声
  begTime:17,begGood:30,begBad:9,begTire:2.4,begBack:.07, // 甘える時間、合う甘え方・合わない甘え方の点、あきるまでの秒数、もどる速さ
};
