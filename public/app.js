const socket = io();
const $ = id => document.getElementById(id);
let myPlayer = 0, roomCode = "";
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400)}
function name(){return $("playerName").value.trim() || "بازیکن"}
$("createBtn").onclick=()=>socket.emit("create-room",name());
$("joinBtn").onclick=()=>socket.emit("join-room",{code:$("roomCode").value,name:name()});
$("rollBtn").onclick=()=>socket.emit("roll-dice");
$("passBtn").onclick=()=>socket.emit("pass-turn");
$("copyBtn").onclick=async()=>{try{await navigator.clipboard.writeText(roomCode);toast("کد اتاق کپی شد")}catch(e){toast("کد اتاق: "+roomCode)}};
socket.on("joined",data=>{myPlayer=data.player;roomCode=data.code;$("lobby").classList.add("hidden");$("game").classList.remove("hidden");$("codeLabel").textContent=roomCode;toast("وارد اتاق شدی!")});
socket.on("notice",toast);
socket.on("game-state",room=>{
  if(!room)return;
  const ready=room.players.length===2;
  $("p1").textContent="⚪ "+(room.players[0]?.name||"بازیکن ۱");
  $("p2").textContent="⚫ "+(room.players[1]?.name||"در انتظار...");
  $("p1").classList.toggle("active",room.state.turn===1);
  $("p2").classList.toggle("active",room.state.turn===2);
  $("rollBtn").disabled=!ready || room.state.turn!==myPlayer || room.state.dice.length>0;
  $("passBtn").disabled=!ready || room.state.turn!==myPlayer;
  $("status").textContent=!ready?"کد اتاق را برای دوستت بفرست تا وارد شود.":(room.state.turn===myPlayer?"نوبت توست.":"نوبت حریف است.");
  const dice=room.state.dice;
  $("dice").innerHTML="🎲 "+(dice.length?dice.map(n=>`<span>${n}</span>`).join(""):"<span>—</span><span>—</span>");
});
function drawPoints(){
  for(const side of ["top","bottom"]){
    const el=$(side);el.innerHTML="";
    for(let i=0;i<12;i++){
      const p=document.createElement("div");p.className="point";
      // Decorative starting checkers only; full legal board state is not implemented yet.
      if((i===0||i===5||i===7||i===11) && (side==="top"||i===0)){
        const c=document.createElement("span");c.className="checker"+(i%2?" dark":"");p.appendChild(c);
      }
      el.appendChild(p);
    }
  }
}
drawPoints();
