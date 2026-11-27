import { drawRubbingArtwork, drawRubbingPaper } from "./rubbingArt";
import { RUBBING_IDS, RUBBING_LOCATIONS, rubbingDay, type RubbingAlbum } from "./rubbingData";

export function createRubbingPostcard(album: RubbingAlbum, day = rubbingDay()) {
  if (!RUBBING_IDS.every(id => album.prints[id])) throw new Error("集齐三张才能制作明信片。");
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("暂时无法绘制明信片。");

  const font = '"Noto Serif SC","Songti SC","SimSun",serif';
  drawRubbingPaper(ctx, 1080, 1440);
  ctx.strokeStyle = "#526450";
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, 988, 1348);
  ctx.strokeStyle = "#ad9772";
  ctx.lineWidth = 1.35;
  ctx.strokeRect(56, 56, 968, 1328);

  ctx.fillStyle = "#76513a";
  ctx.font = `600 26px ${font}`;
  ctx.fillText("云间寺", 94, 125);
  ctx.fillStyle = "#293e34";
  ctx.font = `700 70px ${font}`;
  ctx.fillText("山门拓印", 90, 212);
  ctx.fillStyle = "#6d6652";
  ctx.font = `500 25px ${font}`;
  ctx.fillText(`寺院游览明信片　${day.replaceAll("-", ".")}`, 94, 269);
  ctx.strokeStyle = "#a38c65";
  ctx.beginPath();
  ctx.moveTo(94, 306);
  ctx.lineTo(986, 306);
  ctx.stroke();

  const typography = [
    { x: 323, y: 322, size: 434 },
    { x: 113, y: 840, size: 360 },
    { x: 607, y: 840, size: 360 },
  ];
  RUBBING_IDS.forEach((id, index) => {
    const { x, y, size } = typography[index];
    const location = RUBBING_LOCATIONS[id];
    ctx.save();
    ctx.translate(x, y);
    drawRubbingArtwork(ctx, id, size, size);
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = "#344238";
    ctx.font = `700 31px ${font}`;
    ctx.fillText(location.title, x + size / 2, y + size + 25);
    ctx.fillStyle = "#746651";
    ctx.font = `500 21px ${font}`;
    ctx.fillText(location.name, x + size / 2, y + size + 62);
  });

  ctx.textAlign = "start";
  ctx.fillStyle = "#8a443c";
  ctx.fillRect(903, 116, 76, 76);
  ctx.strokeStyle = "#e5c4a4";
  ctx.strokeRect(909, 122, 64, 64);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f6dcc0";
  ctx.font = `700 23px ${font}`;
  ctx.fillText("云间", 941, 149);
  ctx.fillText("三拓", 941, 177);
  ctx.textAlign = "start";

  ctx.strokeStyle = "#a38c65";
  ctx.beginPath();
  ctx.moveTo(94, 1301);
  ctx.lineTo(986, 1301);
  ctx.stroke();
  ctx.fillStyle = "#566354";
  ctx.font = "24px system-ui, sans-serif";
  ctx.fillText("cloud-temple-mobile.onrender.com", 94, 1351);
  return canvas;
}

export async function saveRubbingPostcard(album: RubbingAlbum) {
  const day = rubbingDay();
  const canvas = createRubbingPostcard(album, day);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("明信片暂时无法保存。");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `云间寺-山门拓印-${day}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
