import { io } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost' 
    ? window.location.origin 
    : 'http://localhost:5000');

export const socket = io(SOCKET_URL, {
  autoConnect: false, // Recommended to connect manually in useEffect
});

export default socket;
