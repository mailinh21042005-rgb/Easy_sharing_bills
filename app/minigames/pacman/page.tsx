"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Web adaptation of Atlantis-Maze-Cpp-Group9: Maze.cpp / PlayState.cpp.
const ASSETS = "/minigames/pacman/";
const DIRS = [[0,-1],[1,0],[0,1],[-1,0]] as const;
const KEYS: Record<string, number> = {ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,KeyW:0,KeyD:1,KeyS:2,KeyA:3};
const LEVELS = [{cols:16,rows:12,time:40,speed:30,cheese:10},{cols:24,rows:18,time:65,speed:50,cheese:30},{cols:48,rows:36,time:100,speed:80,cheese:60}];
const MODES = ["Normal – Bắt Jerry","Speed – Chạy đua thời gian","Limit – Thu thập phô mai","Special – Jerry trốn Tom"];
type Status = "ready" | "playing" | "paused" | "won" | "lost";
type Maze = {cols:number; rows:number; walls:number[]};
type Game = {maze:Maze; player:number; target:number; enemy:number; cheese:Set<number>; score:number; remaining:number; mode:number; status:Status; hint:number[]; moveAt:number; enemyAt:number};
function neighbor(m:Maze, i:number, d:number) {
  const [dx,dy] = DIRS[d]; const x=i%m.cols+dx, y=Math.floor(i/m.cols)+dy;
  return x<0||y<0||x>=m.cols||y>=m.rows ? -1 : y*m.cols+x;
}
function createMaze(cols:number, rows:number):Maze {
  const m={cols,rows,walls:Array<number>(cols*rows).fill(15)};
  const seen=new Set([0]), stack=[0];
  while(stack.length) {
    const i=stack[stack.length-1];
    const choices=DIRS.map((_,d)=>d).filter(d=>{const j=neighbor(m,i,d); return j>=0&&!seen.has(j);});
    if(!choices.length){stack.pop();continue;}
    const d=choices[Math.floor(Math.random()*choices.length)], j=neighbor(m,i,d);
    m.walls[i]&=~(1<<d);m.walls[j]&=~(1<<((d+2)%4));seen.add(j);stack.push(j);
  }
  return m;
}
function pathBetween(m:Maze,start:number,end:number):number[] {
  const prev=Array<number>(m.walls.length).fill(-2), q=[start];prev[start]=-1;
  for(let h=0;h<q.length;h++){
    const i=q[h];if(i===end){const path=[];for(let j=end;j!==-1;j=prev[j])path.push(j);return path.reverse();}
    for(let d=0;d<4;d++){if(m.walls[i]&(1<<d))continue;const j=neighbor(m,i,d);if(j>=0&&prev[j]===-2){prev[j]=i;q.push(j);}}
  }return [];
}
function randomFree(m:Maze, excluded:Set<number>) {
  const allowed=m.walls.map((_,i)=>i).filter(i=>!excluded.has(i));
  return allowed.length?allowed[Math.floor(Math.random()*allowed.length)]:-1;
}
function makeGame(level:number, mode:number):Game {
  const l=LEVELS[mode===3?1:level], maze=createMaze(l.cols,l.rows);
  const player=0;const budget=mode===1?l.speed:mode===2?120:mode===3?90:l.time;
  const reachable=maze.walls.map((_,i)=>i).filter(i=>i!==player);
  const distance=Array<number>(maze.walls.length).fill(-1), queue=[player];distance[player]=0;
  for(let h=0;h<queue.length;h++){
    const i=queue[h];for(let d=0;d<4;d++){
      if(maze.walls[i]&(1<<d))continue;const j=neighbor(maze,i,d);
      if(j>=0&&distance[j]<0){distance[j]=distance[i]+1;queue.push(j);}
    }
  }
  // Avoid generating timed levels whose only solution is too long at web movement speed.
  const candidates=reachable.filter(i=>{const n=distance[i];return n>=15&&n<=budget*4;});
  const target=candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:randomFree(maze,new Set([player]));
  const distant=reachable.filter(i=>i!==target&&distance[i]>59);
  const enemy=mode===3?(distant.length?distant[Math.floor(Math.random()*distant.length)]:randomFree(maze,new Set([player,target]))):-1;
  const cheese=new Set<number>();const n=mode===2?l.cheese:mode===3?15:0;
  for(let i=0;i<n;i++){const pos=randomFree(maze,new Set([player,target,enemy,...cheese]));if(pos>=0)cheese.add(pos);}
  return {maze,player,target,enemy,cheese,score:0,remaining:budget,mode,status:"ready",hint:[],moveAt:0,enemyAt:0};
}
function movePlayer(g:Game,d:number){
  if(g.maze.walls[g.player]&(1<<d))return false;
  const j=neighbor(g.maze,g.player,d);if(j<0)return false;g.player=j;g.hint=[];
  if(g.cheese.delete(j)){
    g.score++;
    if(g.mode===2){const n=randomFree(g.maze,new Set([g.player,...g.cheese]));if(n>=0)g.cheese.add(n);}
  }
  if(g.mode===3&&g.player===g.enemy)g.status="lost";
  else if(g.mode!==2&&g.player===g.target)g.status="won";
  return true;
}
function advance(g:Game,dt:number,d:number|undefined){
  if(g.status!=="playing")return;
  g.remaining=Math.max(0,g.remaining-dt);g.moveAt-=dt;g.enemyAt-=dt;
  if(d!==undefined&&g.moveAt<=0){movePlayer(g,d);g.moveAt=g.mode===3?Math.max(.075,.14*Math.pow(.91,g.score)):.13;}
  if(g.status!=="playing")return;
  if(g.mode===3&&g.enemyAt<=0){const path=pathBetween(g.maze,g.enemy,g.player);if(path.length>1)g.enemy=path[1];g.enemyAt=.27;if(g.enemy===g.player)g.status="lost";}
  if(g.status==="playing"&&g.remaining<=0)g.status=g.mode===2?"won":"lost";
}
type Pictures=Partial<Record<"tom"|"jerry"|"cheese"|"goal"|"background",HTMLImageElement>>;
function draw(ctx:CanvasRenderingContext2D,g:Game,pictures:Pictures){
  const {cols,rows,walls}=g.maze;const s=960/cols;const h=rows*s;
  ctx.fillStyle="#0a2942";ctx.fillRect(0,0,960,h);
  if(pictures.background?.naturalWidth){ctx.globalAlpha=.27;ctx.drawImage(pictures.background,0,0,960,h);ctx.globalAlpha=1;}
  ctx.strokeStyle="#56bcb1";ctx.lineWidth=Math.max(1.1,s*.055);ctx.beginPath();
  for(let i=0;i<walls.length;i++){const x=i%cols*s,y=Math.floor(i/cols)*s,w=walls[i];
    if(w&1){ctx.moveTo(x,y);ctx.lineTo(x+s,y);}if(w&2){ctx.moveTo(x+s,y);ctx.lineTo(x+s,y+s);}
    if(w&4){ctx.moveTo(x,y+s);ctx.lineTo(x+s,y+s);}if(w&8){ctx.moveTo(x,y);ctx.lineTo(x,y+s);}}
  ctx.stroke();
  function token(i:number,key:keyof Pictures,color:string,scale=.72){if(i<0)return;const x=(i%cols+.5)*s,y=(Math.floor(i/cols)+.5)*s,size=s*scale;const img=pictures[key];if(img?.naturalWidth){ctx.drawImage(img,x-size/2,y-size/2,size,size);}else{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size/2,0,Math.PI*2);ctx.fill();}}
  for(const i of g.hint){ctx.fillStyle="#facc15";ctx.beginPath();ctx.arc((i%cols+.5)*s,(Math.floor(i/cols)+.5)*s,s*.10,0,Math.PI*2);ctx.fill();}
  for(const i of g.cheese)token(i,"cheese","#fbbf24",.45);
  if(g.mode!==2)token(g.target,g.mode===3?"goal":"jerry",g.mode===3?"#5eead4":"#fb923c");
  if(g.mode===3)token(g.enemy,"tom","#f87171");
  token(g.player,g.mode===3?"jerry":"tom","#93c5fd");
}
const buttonClass="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-sm font-medium text-[var(--text)] disabled:opacity-50";

export default function AtlantisPage(){
  const [level,setLevel]=useState(0),[mode,setMode]=useState(0),[muted,setMuted]=useState(false);
  const [hud,setHud]=useState({status:"ready" as Status,remaining:40,score:0});
  const canvas=useRef<HTMLCanvasElement>(null), game=useRef<Game|null>(null), pictures=useRef<Pictures>({});
  const held=useRef(new Map<string,number>()), audio=useRef<{bg:HTMLAudioElement;win:HTMLAudioElement;lose:HTMLAudioElement}|null>(null);
  const muteRef=useRef(false);
  function sync(){const g=game.current;if(g)setHud({status:g.status,remaining:Math.ceil(g.remaining),score:g.score});}
  function fresh(l=level,m=mode){held.current.clear();audio.current?.bg.pause();audio.current?.win.pause();audio.current?.lose.pause();game.current=makeGame(l,m);sync();}
  function toggle(){const g=game.current;if(!g)return;if(g.status==="won"||g.status==="lost")return;
    if(g.status==="playing"){g.status="paused";held.current.clear();audio.current?.bg.pause();}else{g.status="playing";g.moveAt=0;g.enemyAt=.27;if(!muteRef.current)void audio.current?.bg.play().catch(()=>{});}sync();}
  function toggleAudio(){const next=!muted;setMuted(next);muteRef.current=next;const a=audio.current;if(a){a.bg.muted=next;a.win.muted=next;a.lose.muted=next;if(next)a.bg.pause();else if(game.current?.status==="playing")void a.bg.play().catch(()=>{});}}
  useEffect(()=>{
    const heldKeys = held.current;
    game.current=makeGame(0,0);
    const files={tom:"tomface.png",jerry:"jerryface.png",cheese:"cheese.png",goal:"goal.png",background:"background.jpg"} as const;
    for(const key of Object.keys(files) as (keyof typeof files)[]){const img=new window.Image();img.src=ASSETS+"images/"+files[key];pictures.current[key]=img;}
    const a={bg:new Audio(ASSETS+"sounds/ingame.mp3"),win:new Audio(ASSETS+"sounds/win.mp3"),lose:new Audio(ASSETS+"sounds/lose.mp3")};a.bg.loop=true;a.bg.volume=.35;a.win.volume=.6;a.lose.volume=.6;audio.current=a;
    const keyDown=(e:KeyboardEvent)=>{if(game.current?.status!=="playing"||!(e.code in KEYS)||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return;e.preventDefault();held.current.set(e.code,KEYS[e.code]);};
    const keyUp=(e:KeyboardEvent)=>{if(game.current?.status==="playing"&&e.code in KEYS)e.preventDefault();held.current.delete(e.code);};
    const pause=()=>{held.current.clear();if(game.current?.status==="playing"){game.current.status="paused";a.bg.pause();sync();}};
    const visibility=()=>{if(document.hidden)pause();};
    window.addEventListener("keydown",keyDown,{passive:false});window.addEventListener("keyup",keyUp,{passive:false});window.addEventListener("blur",pause);document.addEventListener("visibilitychange",visibility);
    let raf=0,last=performance.now();let prev="";
    const loop=(now:number)=>{const g=game.current,dt=Math.min(.1,(now-last)/1000);last=now;if(g){const old=g.status;const dirs=Array.from(held.current.values());advance(g,dt,dirs[dirs.length-1]);if(old==="playing"&&(g.status==="won"||g.status==="lost")){held.current.clear();a.bg.pause();const s=g.status==="won"?a.win:a.lose;s.currentTime=0;if(!muteRef.current)void s.play().catch(()=>{});}
      const c=canvas.current?.getContext("2d");if(c)draw(c,g,pictures.current);const k=`${g.status}:${Math.ceil(g.remaining)}:${g.score}`;if(k!==prev){prev=k;sync();}}
      raf=requestAnimationFrame(loop);};raf=requestAnimationFrame(loop);
    return()=>{cancelAnimationFrame(raf);window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);window.removeEventListener("blur",pause);document.removeEventListener("visibilitychange",visibility);heldKeys.clear();a.bg.pause();a.win.pause();a.lose.pause();audio.current=null;};
  },[]);
  const playing=hud.status==="playing",ended=hud.status==="won"||hud.status==="lost";
  return <main className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6">
    <h1 className="text-2xl font-bold text-[var(--text)]">Atlantis Maze – Tom &amp; Jerry</h1>
    <p className="mt-2 text-sm text-[var(--text-muted)]">Tìm đường qua mê cung san hô trước khi hết giờ.</p>
    <div className="hud-card mt-5 rounded-3xl p-3 sm:p-5">
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 text-sm">Chế độ<select value={mode} onChange={e=>{const m=Number(e.target.value);setMode(m);fresh(level,m);}} className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text)]">{MODES.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
        <label className="text-sm">Độ khó<select value={mode===3?1:level} disabled={mode===3} onChange={e=>{const l=Number(e.target.value);setLevel(l);fresh(l,mode);}} className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text)]">{["Dễ","Vừa","Khó"].map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
        <button type="button" className={buttonClass} onClick={toggleAudio}>{muted?"Bật âm thanh":"Tắt âm thanh"}</button>
      </div>
      <div className="mb-3 flex flex-wrap justify-between gap-2 text-sm font-semibold"><span>Thời gian: {hud.remaining}s</span><span>Điểm: {hud.score}</span><span role="status">{({ready:"Sẵn sàng",playing:"Đang chơi",paused:"Tạm dừng",won:"Hoàn thành!",lost:"Thua cuộc"})[hud.status]}</span></div>
      <canvas ref={canvas} width={960} height={720} aria-label="Mê cung Atlantis" className="block h-auto w-full rounded-xl bg-[#0a2942]"/>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={ended} onClick={toggle} className="min-h-11 flex-1 rounded-xl [background:var(--button-primary)] px-4 py-2 text-sm font-semibold text-[var(--button-primary-text)] disabled:opacity-50">{playing?"Tạm dừng":"Chơi / Tiếp tục"}</button>
        <button type="button" className={buttonClass} onClick={()=>fresh()}>Chơi lại</button>
        <button type="button" className={buttonClass} disabled={!playing||mode>1} onClick={()=>{const g=game.current;if(g)g.hint=pathBetween(g.maze,g.player,g.target).slice(1,6);}}>Gợi ý</button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[{d:3,label:"← Trái"},{d:0,label:"↑ Lên"},{d:2,label:"↓ Xuống"},{d:1,label:"→ Phải"}].map(({d,label})=><button key={d} type="button" disabled={!playing} className={buttonClass+" touch-none select-none"} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.set(`p${e.pointerId}`,d);}} onPointerUp={e=>held.current.delete(`p${e.pointerId}`)} onPointerCancel={e=>held.current.delete(`p${e.pointerId}`)} onLostPointerCapture={e=>held.current.delete(`p${e.pointerId}`)}>{label}</button>)}
      </div>
      <p className="mt-3 text-xs text-[var(--text-muted)]">Máy tính: phím mũi tên hoặc WASD. Điện thoại: giữ nút điều hướng. {mode===2?"Thu thập càng nhiều phô mai càng tốt trong 120 giây.":mode===3?"Đến tàu ngầm và tránh Tom; phô mai giúp tăng tốc.":"Tìm Jerry trước khi hết thời gian."}</p>
    </div>
    <Link href="/minigames" className="mt-5 inline-block text-[var(--primary)] underline">Quay về danh sách game</Link>
  </main>;
}
