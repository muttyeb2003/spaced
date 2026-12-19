import {readDesign} from './workspace.js'
const btn=(id,label,c='light')=>'<button type="button" id="'+id+'" class="'+c+'">'+label+'</button>'
export function connect({get,apply,modal,dialog,notify}){
 let deadline,peer,channel,handle,base,tracked,previous,timer,busy,host,revision=0,pending
 const $=s=>dialog.querySelector('#'+s)
 const pill=document.querySelector('#sessionStatus')
 const report=message=>{if($('pairState'))$('pairState').textContent=message;else notify(message)}
 function end(message){
 clearTimeout(deadline);clearInterval(timer);timer=null
 const p=peer
 peer=channel=handle=tracked=pending=null
 p?.close()
 pill.hidden=true
 if(message)notify(message)
 }
 function start(label){
 clearTimeout(deadline)
 tracked=get();previous=JSON.stringify(tracked)
 pill.hidden=false;pill.textContent=label+' · Stop'
 dialog.close();notify(label)
 timer=setInterval(tick,750)
 }
 pill.onclick=()=>end('Disconnected')
 function receive(data){
 const room=readDesign(data)
 if(dialog.open){pending=room;return}
 apply(room);tracked=get();previous=JSON.stringify(tracked)
 }
 function send(){
 const data=readDesign(get())
 if(host)revision++
 channel.send(JSON.stringify({revision,data}))
 previous=JSON.stringify(get())
 }
 async function tick(){
 if(!tracked||busy)return
 if(tracked!==get())return end('Sync stopped · room changed')
 if(pending){
 if(dialog.open)return
 const copy=pending;pending=null
 if(previous!==JSON.stringify(get()))return end('Both rooms changed. Sync stopped to protect your edits.')
 receive(copy);if(channel&&host)send()
 }
 const current=JSON.stringify(get())
 try{
 if(channel?.readyState==='open'){
 if(current!==previous)send()
 return
 }
 if(!handle)return
 busy=true
 const file=handle
 const raw=await read(file)
 if(file!==handle)return
 if(raw!==base){
 if(current!==previous)return end('Both copies changed. Reconnect to choose a version.')
 receive(JSON.parse(raw));base=raw
 }else if(current!==previous){
 const data=JSON.stringify(readDesign(get()))
 await write(file,data)
 if(file===handle){previous=current;base=data}
 }
 }catch{end('Sync stopped. Check the file or reconnect.')}finally{busy=false}
 }
 function attach(c,p){
 if(peer!==p)return
 channel=c
 c.onopen=()=>{
 if(p!==peer)return
 if(tracked!==get())return end('Room changed. Start again.')
 start('Live room')
 if(host)send()
 }
 c.onclose=()=>{if(p===peer)end('Live room ended')}
 c.onmessage=e=>{
 if(peer!==p)return
 try{
 if(typeof e.data!=='string'||e.data.length>50000||tracked!==get())throw Error()
 const packet=JSON.parse(e.data)
 if(!Number.isSafeInteger(packet.revision))throw Error()
 if(host&&packet.revision!==revision){send();return}
 if(!host&&packet.revision<revision)return
 revision=packet.revision
 receive(packet.data)
 if(host&&!pending)send()
 }catch{end('Live edits paused. Reconnect to continue.')}
 }
 }
 async function pair(isHost){
 const internet=$('internet').checked
 host=isHost;revision=0;tracked=get()
 const p=peer=new RTCPeerConnection({iceServers:internet?[{urls:'stun:stun.l.google.com:19302'}]:[]})
 p.onconnectionstatechange=()=>{if(peer===p&&p.connectionState==='failed'){end();open();report('Network blocked the connection. Try other networks or share a room file.')}}
 const incoming='<label>Paste '+(host?'reply':'invite')+' code<textarea id="remote" maxlength="30000"></textarea></label>'+btn('accept',host?'Connect':'Create reply','primary')
 const outgoing='<label>Your '+(host?'invite':'reply')+' code<textarea id="localCode" readonly></textarea></label>'+btn('copyCode','Copy code')
 modal(host?'Invite one editor':'Join a room','<div class="hub"><small>Keep both devices here until connected. Share codes privately with someone you trust.</small><p id="pairState"></p>'+(host?outgoing+incoming:incoming+outgoing)+'</div>')
 const field=$('localCode')
 $('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(field.value);report('Copied')}catch{field.select()}}
 async function offer(description){
 report('Preparing connection…')
 await p.setLocalDescription(description)
 if(p.iceGatheringState!=='complete')await new Promise(done=>{p.onicegatheringstatechange=()=>{if(p.iceGatheringState==='complete')done()};setTimeout(done,5500)})
 if(p!==peer)return
 field.value=btoa(p.localDescription.sdp)
 report(host?'Send your invite and paste the reply below.':'Send your reply back to the host.')
 }
 $('accept').onclick=async()=>{
 try{
 const sdp=atob($('remote').value.trim())
 if(!sdp.includes('m=application')||/m=(audio|video)/.test(sdp))throw Error()
 await p.setRemoteDescription({type:host?'answer':'offer',sdp})
 if(!host)await offer(await p.createAnswer())
 else report('Connecting…')
 }catch{report('Check the code or make a new invitation.')}
 }
 if(host){attach(p.createDataChannel('room'),p);await offer(await p.createOffer())}
 else p.ondatachannel=e=>attach(e.channel,p)
 }
 async function read(f){
 const file=await f.getFile()
 if(file.size>50000)throw Error()
 return file.text()
 }
 async function write(f,data){
 const out=await f.createWritable()
 await out.write(data);await out.close()
 }
 async function link(create){
 try{
 const opts={types:[{description:'Spaced room',accept:{'application/json':['.json']}}]}
 const file=create?await showSaveFilePicker({...opts,suggestedName:'Spaced-room.json'}):(await showOpenFilePicker(opts))[0]
 if(await file.requestPermission({mode:'readwrite'})!=='granted')throw Error()
 if(create){base=JSON.stringify(readDesign(get()));await write(file,base)}
 else{base=await read(file);const q=readDesign(JSON.parse(base));apply(q)}
 handle=file;start('File linked')
 }catch(e){if(e.name!=='AbortError')report('Select a writable Spaced room file.')}
 }
 function open(){
 if(tracked||peer)end()
 modal('Sync & collaborate','<div class="hub"><h3>Live room</h3><p>Pair two devices on the same Wi-Fi. Both can edit the host’s room, including prices. Save first. Joining replaces the current view. Take turns editing. Closing the page ends the session.</p><label><input id="internet" type="checkbox"> Try other networks using Google STUN</label><small>Connection codes can reveal network addresses. Only exchange them with a trusted person. Some networks block direct connections.</small>'+btn('hostRoom','Create invite','primary')+btn('joinRoom','Join a room')+'<h3>Cloud folder</h3><p>Use a synced folder like OneDrive on a supported desktop browser. Edits update the linked file while this tab stays open. Use one editor at a time. Anyone with file access can read names and prices.</p>'+('showSaveFilePicker' in window?btn('newFile','Create linked file')+btn('existingFile','Link existing file'):'<small>This browser supports manual transfer. Save a room file to your cloud drive, then use Projects → Import a room to reopen it.</small>')+btn('sendFile','Share room file')+'<div id="pairState"></div></div>')
 for(const id of ['hostRoom','joinRoom'])$(id).onclick=()=>pair(id==='hostRoom').catch(()=>end('Direct connection unavailable'))
 if($('newFile')){$('newFile').onclick=()=>link(true);$('existingFile').onclick=()=>link(false)}
 $('sendFile').onclick=async()=>{
 const file=new File([JSON.stringify(readDesign(get()))],'Spaced-room.json',{type:'application/json'})
 try{if(navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 }
 dialog.addEventListener('close',()=>{if(peer&&!timer&&!dialog.open)end()})
 return {open,end}
}
