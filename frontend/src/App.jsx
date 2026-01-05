import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";

const socket = io("http://localhost:3000");

export default function App() {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);

  const [role, setRole] = useState("");


  useEffect(() => {
    const selectedRole =
      window.location.hash === "#sender" ? "sender" : "receiver";

    setRole(selectedRole);
    socket.emit("role", { type: selectedRole });
  }, []);

 
  useEffect(() => {
    if (!role) return;

    async function init() {
      
      pcRef.current = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      localVideoRef.current.srcObject = stream;

   
      stream.getTracks().forEach((track) => {
        pcRef.current.addTrack(track, stream);
      });

      
      pcRef.current.ontrack = (event) => {
        remoteVideoRef.current.srcObject = event.streams[0];
      };

      pcRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice-candidate", event.candidate);
        }
      };

  
      socket.on("offer", async (offer) => {
        if (role !== "receiver") return;

        await pcRef.current.setRemoteDescription(offer);

        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);

        socket.emit("answer", answer);
      });

      // 7️⃣ Sender gets answer
      socket.on("answer", async (answer) => {
        if (role !== "sender") return;
        await pcRef.current.setRemoteDescription(answer);
      });

      // 8️⃣ ICE from other peer
      socket.on("ice-candidate", async (candidate) => {
        await pcRef.current.addIceCandidate(candidate);
      });
    }

    init();

    return () => {
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
    };
  }, [role]);

  // 🔹 Sender starts call
  const startCall = async () => {
    if (role !== "sender") return;

    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);

    socket.emit("offer", offer);
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>WebRTC P2P Video Call</h2>
      <h4>Role: {role}</h4>

      <div style={{ display: "flex", gap: "20px" }}>
        <div>
          <p>Local Video</p>
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            width="300"
          />
        </div>

        <div>
          <p>Remote Video</p>
          <video ref={remoteVideoRef} autoPlay playsInline width="300" />
        </div>
      </div>

      {role === "sender" && (
        <button onClick={startCall} style={{ marginTop: "20px" }}>
          Start Call
        </button>
      )}
    </div>
  );
}
