import fs from "node:fs";
import pkg from "@tonejs/midi";
const { Midi } = pkg;


// === 你想要的基础设置（先用常见值，之后可调） ===
const BPM = 70;            // 爱之梦常见范围 60~80
const TS_NUM = 4;          // 拍号分子（4/4）
const TS_DEN = 4;          // 拍号分母（基本都是4）

// === 你的 MIDI 路径 ===
const MIDI_PATH = "public/midi/chno0902.mid";

// 计算前24小节的秒数
function get24BarsInSeconds() {
  return 24 * TS_NUM * (60 / BPM);
}

function pickTracks(midi) {
  const tracks = midi.tracks
    .filter(t => t.notes && t.notes.length > 0)
    .map((t, idx) => ({
      idx,
      name: t.name || "",
      count: t.notes.length,
      min: Math.min(...t.notes.map(n => n.midi)),
      max: Math.max(...t.notes.map(n => n.midi)),
    }))
    .sort((a, b) => b.count - a.count);

  return tracks;
}

function main() {
  const data = fs.readFileSync(MIDI_PATH);
  const midi = new Midi(data);

  const tracks = pickTracks(midi);
  console.log("== Tracks (sorted by note count) ==");
  for (const t of tracks.slice(0, 8)) {
    console.log(`#${t.idx} notes=${t.count} range=${t.min}-${t.max} name="${t.name}"`);
  }

  // 经验：右手通常音高更高；我们从“音符最多”里挑“平均音高更高”的
  const candidates = tracks.slice(0, 4).map(t => {
    const tr = midi.tracks[t.idx];
    const avg = tr.notes.reduce((s, n) => s + n.midi, 0) / tr.notes.length;
    return { ...t, avg };
  }).sort((a, b) => b.avg - a.avg);

  const melodyTrackIdx = candidates[0]?.idx ?? tracks[0]?.idx ?? 0;
  const tr = midi.tracks[melodyTrackIdx];

  console.log(`\n== Using track #${melodyTrackIdx} as melody (avgPitch high) ==`);

  // 处理前24个小节
  const MAX_SECONDS = get24BarsInSeconds();
  
  // 过滤出前24小节的音符
  const allNotes = tr.notes.filter(n => n.time < MAX_SECONDS);
  
  // 保留所有音符，包括左手部分（不再只过滤高音）
  // 按时间排序
  const melodyNotes = allNotes.sort((a, b) => a.time - b.time);
  
  // 增加音符数量，确保覆盖24小节的完整旋律
  const MAX_NOTES = 150; // 增加到150个音符，确保覆盖24小节
  const optimizedNotes = melodyNotes.slice(0, MAX_NOTES);
  
  // 直接输出秒数，保留3位小数
  const notes = optimizedNotes.map(n => ({
    time: Number(n.time.toFixed(3)),
    note: n.name, // e.g. "Ab4"
    duration: Number(n.duration.toFixed(3)),
    // velocity: Number(n.velocity.toFixed(3)), // 你想要也能加
  }));
  
  console.log(`
== Optimized melody notes (${optimizedNotes.length} notes) ==`);
  console.log(`Processing ${MAX_SECONDS.toFixed(2)} seconds (24 bars)`);
  console.log(`Including all notes (both left and right hand parts)`);
  console.log(`Limited to first ${MAX_NOTES} notes`);

  // loopEnd：用最后一个音符的结束时间
  const last = optimizedNotes[optimizedNotes.length - 1];
  const loopEnd = Number((last.time + last.duration).toFixed(3));
  console.log("\nSuggested loopEnd:", loopEnd);

  console.log("\n== Paste this into constants.ts notes: ==");
  console.log(JSON.stringify(notes, null, 2));
}

main();
