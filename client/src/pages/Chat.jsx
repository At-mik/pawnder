import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import ChatWindow from '../components/ChatWindow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchMessages } from '../services/messageService.js';
import { fetchMatches } from '../services/matchService.js';
import { connectSocket } from '../services/socket.js';

const Chat = () => {
  const { matchId } = useParams();
  const { user } = useAuth();
  const bottomRef = useRef(null);

  const [matches, setMatches] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeMatch = useMemo(
    () => matches.find((match) => String(match.id) === String(matchId)),
    [matches, matchId],
  );

  useEffect(() => {
    const loadChatData = async () => {
      setLoading(true);
      setError('');

      try {
        const [matchesResponse, messagesResponse] = await Promise.all([fetchMatches(), fetchMessages(matchId)]);
        setMatches(matchesResponse.matches || []);
        setMessages(messagesResponse.messages || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load chat.');
      } finally {
        setLoading(false);
      }
    };

    loadChatData();
  }, [matchId]);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) {
      return;
    }

    const joinRoom = () => {
      socket.emit('joinMatch', { matchId: Number(matchId) });
    };

    const handleReceiveMessage = (payload) => {
      if (String(payload.match_id) !== String(matchId)) {
        return;
      }

      setMessages((prev) => [...prev, payload]);
    };

    if (socket.connected) {
      joinRoom();
    }

    socket.on('connect', joinRoom);
    socket.on('receiveMessage', handleReceiveMessage);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('receiveMessage', handleReceiveMessage);
    };
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (event) => {
    event.preventDefault();

    const text = messageText.trim();
    if (!text) {
      return;
    }

    const socket = connectSocket();
    if (!socket) {
      setError('Socket is disconnected.');
      return;
    }

    socket.emit(
      'sendMessage',
      {
        matchId: Number(matchId),
        message: text,
      },
      (ack) => {
        if (!ack?.success) {
          setError(ack?.message || 'Unable to send message.');
        }
      },
    );

    setMessageText('');
  };

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-3xl font-bold text-slateink">
          Chat {activeMatch ? `with ${activeMatch.other_pet.name}` : ''}
        </h1>
        <p className="text-sm text-slate-500">Make plans for a real walk.</p>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading chat...</p>}
      {error && <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}

      {!loading && <ChatWindow messages={messages} currentUserId={user?.id} />}

      <div ref={bottomRef} />

      <form onSubmit={handleSendMessage} className="card-soft flex items-center gap-2 p-2">
        <input
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          placeholder="Send a message..."
          className="input-field"
        />
        <button type="submit" className="btn-primary px-4 py-3">
          Send
        </button>
      </form>
    </section>
  );
};

export default Chat;
