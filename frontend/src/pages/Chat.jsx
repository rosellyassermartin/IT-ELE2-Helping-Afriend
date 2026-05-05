import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function Chat() {
  const [conversations, setConversations] = useState([]);
  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [user, setUser] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      const { data } = await supabase.from('conversations').select('*, listing:listings(title)').or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);
      setConversations(data || []);
    };
    init();
  }, []);

  useEffect(() => {
    if (!activeConvo) return;
    const fetch = async () => {
      const { data } = await supabase.from('messages').select('*').eq('conversation_id', activeConvo.id).order('created_at');
      setMessages(data || []);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    };
    fetch();

    const sub = supabase.channel(`msgs-${activeConvo.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${activeConvo.id}` },
        (payload) => { setMessages((prev) => [...prev, payload.new]); setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); })
      .subscribe();

    return () => supabase.removeChannel(sub);
  }, [activeConvo]);

  const sendMessage = async () => {
    if (!newMessage.trim()) return;
    await supabase.from('messages').insert([{ conversation_id: activeConvo.id, sender_id: user.id, content: newMessage.trim() }]);
    setNewMessage('');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-sm px-8 py-4 flex items-center gap-4">
        <Link to="/dashboard" className="text-gray-400 hover:text-indigo-600 transition">← Back</Link>
        <span className="text-lg font-bold text-indigo-700">💬 Messages</span>
      </nav>

      <div className="flex flex-1 max-w-5xl mx-auto w-full px-4 py-6 gap-4">
        {/* Sidebar */}
        <div className="w-72 bg-white rounded-2xl shadow overflow-y-auto">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-700 text-sm">Conversations</h3>
          </div>
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No conversations yet.</div>
          ) : (
            conversations.map((c) => (
              <button key={c.id} onClick={() => setActiveConvo(c)}
                className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-indigo-50 transition ${activeConvo?.id === c.id ? 'bg-indigo-50' : ''}`}>
                <p className="text-sm font-semibold text-gray-800 truncate">{c.listing?.title || 'Listing'}</p>
                <p className="text-xs text-gray-400">Tap to open</p>
              </button>
            ))
          )}
        </div>

        {/* Chat Window */}
        <div className="flex-1 bg-white rounded-2xl shadow flex flex-col">
          {!activeConvo ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">Select a conversation</div>
          ) : (
            <>
              <div className="p-4 border-b border-gray-100">
                <p className="font-bold text-gray-700">{activeConvo.listing?.title || 'Chat'}</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                {messages.map((m) => (
                  <div key={m.id} className={`max-w-xs px-4 py-2 rounded-2xl text-sm ${m.sender_id === user?.id ? 'bg-indigo-600 text-white self-end' : 'bg-gray-100 text-gray-800 self-start'}`}>
                    {m.content}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              <div className="p-4 border-t border-gray-100 flex gap-3">
                <input value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                <button onClick={sendMessage} className="bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition">
                  Send
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
