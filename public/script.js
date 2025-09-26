

document.addEventListener("DOMContentLoaded", () => {

const socket = io();

// Chat
const chat = document.getElementById('chat');
const input = document.getElementById('mensaje');
const btn = document.getElementById('btnEnviar').addEventListener('click', enviarMensaje);

//Enter funciona
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enviarMensaje();
  }
});

function enviarMensaje() {
  const texto = input.value;
  socket.emit('mensaje', texto);
  chat.value += `Yo: ${texto}\n`;
  input.value = '';
}

socket.on('mensaje', texto => {
  chat.value += `Otro: ${texto}\n`;
});




let localStream;
let remoteStream;
let peerConnection;



const servers = {
  iceServers: [{ urls: [ "stun:eu-turn2.xirsys.com" ]}, 
  { username: "ueHgyBknkPyoPFv0dTZhRjUlJLHqEuQTz2pjZK2W5Jfhh3mwBJw7Cw1JjZpivwenAAAAAGgWGQ9raW1p",
     credential: "f29fd868-2821-11f0-a576-0242ac140004",
      urls: [
         "turn:eu-turn2.xirsys.com:80?transport=udp",
         "turn:eu-turn2.xirsys.com:3478?transport=udp",
         "turn:eu-turn2.xirsys.com:80?transport=tcp",
         "turn:eu-turn2.xirsys.com:3478?transport=tcp",
         "turns:eu-turn2.xirsys.com:443?transport=tcp",
         "turns:eu-turn2.xirsys.com:5349?transport=tcp"
   ]}]
};



const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");

// Obtener cámara y micro
navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  .then(stream => {
    localStream = stream;
    localVideo.srcObject = stream;

   // Cuando el usuario se conecta, inicia conexión WebRTC
    socket.emit('webrtc', { type: 'join' });
  });

// Mensajes de señalización vía Socket.io
socket.on('webrtc', async (data) => {
  switch (data.type) {
    case 'join':
      await createOffer(); break;
    case 'offer':
      await handleOffer(data.offer); break;
    case 'answer':
      await handleAnswer(data.answer); break;
    case 'candidate':
      if (data.candidate) {
        await peerConnection.addIceCandidate(data.candidate);
      }
      break;
  }
});

// Crear conexión y oferta
async function createOffer() {
  peerConnection = new RTCPeerConnection(servers);
  setupPeer();

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);
  socket.emit('webrtc', { type: 'offer', offer });
}

// Manejar oferta
async function handleOffer(offer) {
  peerConnection = new RTCPeerConnection(servers);
  setupPeer();

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  await peerConnection.setRemoteDescription(offer);
  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);
  socket.emit('webrtc', { type: 'answer', answer });
}

// Manejar respuesta
async function handleAnswer(answer) {
  await peerConnection.setRemoteDescription(answer);
}

// Configuración del peer
function setupPeer() {
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('webrtc', { type: 'candidate', candidate: event.candidate });
    }
  };

  peerConnection.ontrack = (event) => {
    if (!remoteStream) {
      remoteStream = new MediaStream();
      remoteVideo.srcObject = remoteStream;
    }
    remoteStream.addTrack(event.track);
  };
}


//AÑADIR PIZARRA

const canvas = document.getElementById('pizarra');
const ctx = canvas.getContext('2d');
let dibujando = false;

const colorPicker = document.getElementById('color');
const grosorInput = document.getElementById('grosor');

canvas.addEventListener('mousedown', e => {
  dibujando = true;
  dibujar(e.offsetX, e.offsetY, false);
});

canvas.addEventListener('mousemove', e => {
  if (dibujando) {
    dibujar(e.offsetX, e.offsetY, true);
  }
});

canvas.addEventListener('mouseup', () => {
  dibujando = false;
});

canvas.addEventListener('mouseout', () => {
  dibujando = false;
});

function dibujar(x, y, moviendo) {
  ctx.strokeStyle = colorPicker.value;
  ctx.lineWidth = grosorInput.value;

  if (moviendo) {
    ctx.lineTo(x, y);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  // Enviar datos a otros usuarios
  socket.emit('draw', { x, y, moviendo,
    color: ctx.strokeStyle,
    grosor: ctx.lineWidth
   });
}

// Recibir trazos de otros
socket.on('draw', data => {
  ctx.strokeStyle = data.color;
  ctx.lineWidth = data.grosor;

  if (data.moviendo) {
    ctx.lineTo(data.x, data.y);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(data.x, data.y);
  }
});


//Boton de borrar pizarra
const borrarPizarraBtn = document.getElementById('borrar-pizarra');
borrarPizarraBtn.addEventListener('click', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  socket.emit('borrar-pizarra');
});

//recibir si el otro usuario borra la pizarra
socket.on('borrarPizarra', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});

//SELECTOR DE ACORDES

const acordeSelect = document.getElementById('acorde');
const btnEnviarAcorde = document.getElementById('enviarAcorde');
const imagenAcorde = document.getElementById("imagen-acorde");

acordeSelect.addEventListener("change", () => {
    const acorde = acordeSelect.value;
    imagenAcorde.src = `acordes/${acorde}.png`;
    imagenAcorde.style.display = "block";
  });

btnEnviarAcorde.addEventListener('click', () => {
  const acorde = acordeSelect.value;
  socket.emit('acorde', acorde);
});

// Recibir acorde de otro
socket.on('acorde', (acorde) => {
  acordeSelect.value = acorde;
  imagenAcorde.src = `acordes/${acorde}.png`;
  imagenAcorde.style.display = "block";
  document.getElementById("acordes").classList.remove("oculto");

});


//BOTONES FLOTANTES
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      console.log(`Botón clicado: ${btn.dataset.panel}`);
      
      const id = btn.dataset.panel;
      const panel = document.getElementById(id);

      document.querySelectorAll('.panel').forEach(p => {
        if (p.id === id) {
          p.classList.toggle('oculto');
        } else {
          p.classList.add('oculto');
        }
      });
    });
  });

  //Configuramos video y mic

  let camActiva = true;
  let micActivo = true;

  const btnCam = document.getElementById("toggle-cam");
  const btnMic = document.getElementById("toggle-mic");

  btnCam.addEventListener("click", () => {
    camActiva = !camActiva;
    localStream.getVideoTracks().forEach(track => {
      track.enabled = camActiva;
    });
    btnCam.querySelector("img").src = camActiva ? "logos/desactivarCam.png" : "logos/activarCam.png";
  });
  
  btnMic.addEventListener("click", () => {
    micActivo = !micActivo;
    localStream.getAudioTracks().forEach(track => {
      track.enabled = micActivo;
    });
    btnMic.querySelector("img").src = micActivo ? "logos/desactivarMic.png" : "logos/activarMic.png";
  });

 // Hacer los paneles movibles
 document.querySelectorAll('.drag-handle').forEach(handle => {
  const panel = handle.parentElement;
  let isDragging = false;
  let offsetX, offsetY;

  handle.addEventListener('mousedown', (e) => {
    isDragging = true;
    offsetX = e.clientX - panel.offsetLeft;
    offsetY = e.clientY - panel.offsetTop;
    document.body.style.userSelect = "none";
  });

  document.addEventListener('mousemove', (e) => {
    if (isDragging) {
      panel.style.left = `${e.clientX - offsetX}px`;
      panel.style.top = `${e.clientY - offsetY}px`;
    }
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
    document.body.style.userSelect = "auto";
  });
});



});






