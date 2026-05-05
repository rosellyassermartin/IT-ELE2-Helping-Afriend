import supabase from '../config/supabase.js';

export const initSocket = (io) => {
  // Middleware: authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return next(new Error('Invalid token'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.id}`);

    // Join personal room for notifications
    socket.join(`user:${socket.user.id}`);

    // ── Join a conversation room ──────────────────────────────────────
    socket.on('join_conversation', async ({ conversationId }) => {
      try {
        // Verify user is part of this conversation
        const { data: convo } = await supabase
          .from('conversations')
          .select('buyer_id, seller_id')
          .eq('id', conversationId)
          .single();

        if (!convo) return socket.emit('error', { message: 'Conversation not found' });
        if (convo.buyer_id !== socket.user.id && convo.seller_id !== socket.user.id) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        socket.join(`conversation:${conversationId}`);
        socket.emit('joined', { conversationId });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── Send a message ────────────────────────────────────────────────
    socket.on('send_message', async ({ conversationId, content }) => {
      try {
        if (!content?.trim()) return;

        const { data, error } = await supabase.from('messages').insert([{
          conversation_id: conversationId,
          sender_id: socket.user.id,
          content: content.trim(),
        }]).select('*, sender:profiles!sender_id(id, name)').single();

        if (error) return socket.emit('error', { message: error.message });

        // Broadcast to everyone in the conversation room
        io.to(`conversation:${conversationId}`).emit('new_message', data);

        // Update conversation timestamp
        await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── Typing indicator ──────────────────────────────────────────────
    socket.on('typing', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('user_typing', { userId: socket.user.id });
    });

    socket.on('stop_typing', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('user_stop_typing', { userId: socket.user.id });
    });

    // ── Leave conversation ────────────────────────────────────────────
    socket.on('leave_conversation', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.id}`);
    });
  });
};
