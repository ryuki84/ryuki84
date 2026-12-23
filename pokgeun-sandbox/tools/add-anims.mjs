// 같은 뼈대(KayKit)의 다른 파일에서 동작 몇 개만 assets/anims.glb에 더해요.
// 사용: node tools/add-anims.mjs 원본.glb Jump_Idle Jump_Land ...
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, dedup } from '@gltf-transform/functions';
const [src, ...names] = process.argv.slice(2), OUT = 'assets/anims.glb', io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const A = await io.read(OUT), B = await io.read(src), ra = A.getRoot(), nodes = new Map(ra.listNodes().map(n => [n.getName(), n])), buf = ra.listBuffers()[0];
for (const nm of names) {
  const an = B.getRoot().listAnimations().find(a => a.getName() === nm); if (!an) { console.log('없음:', nm); continue; }
  ra.listAnimations().filter(a => a.getName() === nm).forEach(a => a.dispose());
  const out = A.createAnimation(nm); let n = 0; const miss = new Set();
  const copy = a => A.createAccessor().setArray(a.getArray().slice()).setType(a.getType()).setNormalized(a.getNormalized()).setBuffer(buf);
  for (const ch of an.listChannels()) {
    const t = nodes.get(ch.getTargetNode().getName()); if (!t) { miss.add(ch.getTargetNode().getName()); continue; }
    if (ch.getTargetPath() === 'scale') continue;   // 크기는 우리 캐릭터 비율을 그대로
    const s = ch.getSampler(), sm = A.createAnimationSampler().setInput(copy(s.getInput())).setOutput(copy(s.getOutput())).setInterpolation(s.getInterpolation());
    out.addSampler(sm).addChannel(A.createAnimationChannel().setTargetNode(t).setTargetPath(ch.getTargetPath()).setSampler(sm)); n++;
  }
  console.log(nm, n + '개 뼈', miss.size ? '빠진 뼈: ' + [...miss].join() : '');
}
await A.transform(resample(), dedup(), prune({ keepLeaves: true })); await io.write(OUT, A); console.log('동작', ra.listAnimations().length + '개');
