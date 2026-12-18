import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { fetchPublicProfilesMap } from './productService';

export function mapMessageRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    conversationId: row.conversation_id || row.conversationId,
    senderId: row.sender_id || row.senderId,
    content: row.content,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

export function mapConversationRow(row, profilesById = {}, productsById = {}) {
  if (!row) return null;
  const p1 = row.participant_one;
  const p2 = row.participant_two;
  const prod = row.product_id ? productsById[row.product_id] : null;
  const rawMessages = Array.isArray(row.messages) ? row.messages : [];
  const messages = rawMessages
    .map(mapMessageRow)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return {
    id: row.id,
    productId: row.product_id,
    productTitle: prod?.title || row.product_title || 'Campus Item Discussion',
    participants: [p1, p2],
    participantNames: {
      [p1]: profilesById[p1]?.full_name || 'Campus Student',
      [p2]: profilesById[p2]?.full_name || 'Campus Student',
    },
    participantColleges: {
      [p1]: profilesById[p1]?.college_name || 'CampusSwap Member',
      [p2]: profilesById[p2]?.college_name || 'CampusSwap Member',
    },
    messages,
  };
}

export const chatService = {
  async fetchConversations(userId, productsList = []) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };

    const { data, error } = await supabase
      .from('conversations')
      .select('*, messages(*)')
      .or(`participant_one.eq.${userId},participant_two.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const rows = data || [];
    const profilesById = await fetchPublicProfilesMap(
      rows.flatMap((c) => [c.participant_one, c.participant_two])
    );

    const productsById = productsList.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    const missingProductIds = [
      ...new Set(rows.map((c) => c.product_id).filter((id) => id && !productsById[id])),
    ];
    if (missingProductIds.length > 0) {
      const { data: extraProducts } = await supabase
        .from('products')
        .select('id, title')
        .in('id', missingProductIds);
      (extraProducts || []).forEach((p) => {
        productsById[p.id] = p;
      });
    }

    const mapped = rows.map((row) =>
      mapConversationRow(row, profilesById, productsById)
    );
    return { mode: 'supabase', data: mapped };
  },

  async createOrGetConversation({ productId, participantOne, participantTwo, productsList = [] }) {
    if (!isSupabaseConfigured) {
      return { mode: 'demo', data: null };
    }

    let query = supabase
      .from('conversations')
      .select('*, messages(*)')
      .or(
        `and(participant_one.eq.${participantOne},participant_two.eq.${participantTwo}),and(participant_one.eq.${participantTwo},participant_two.eq.${participantOne})`
      );

    if (productId) {
      query = query.eq('product_id', productId);
    } else {
      query = query.is('product_id', null);
    }

    const { data: existingList, error: fetchError } = await query.limit(1);
    if (fetchError) throw fetchError;

    let row = existingList?.[0] || null;
    if (!row) {
      const { data: created, error: createError } = await supabase
        .from('conversations')
        .insert([
          {
            product_id: productId || null,
            participant_one: participantOne,
            participant_two: participantTwo,
          },
        ])
        .select('*, messages(*)')
        .maybeSingle();

      if (createError) throw createError;
      if (!created) {
        throw new Error('Conversation could not be created.');
      }
      row = created;
    }

    const profilesById = await fetchPublicProfilesMap([
      row.participant_one,
      row.participant_two,
    ]);
    const productsById = productsList.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    return {
      mode: 'supabase',
      data: mapConversationRow(row, profilesById, productsById),
    };
  },

  async sendMessage({ conversationId, senderId, content }) {
    if (!isSupabaseConfigured) {
      return {
        mode: 'demo',
        data: {
          id: `msg-${Date.now()}`,
          conversationId,
          senderId,
          content,
          createdAt: new Date().toISOString(),
        },
      };
    }

    const { data, error } = await supabase
      .from('messages')
      .insert([
        {
          conversation_id: conversationId,
          sender_id: senderId,
          content,
        },
      ])
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Message could not be sent.');
    }
    return { mode: 'supabase', data: mapMessageRow(data) };
  },

  /**
   * Subscribes to Supabase Realtime INSERT events on `messages` for a conversation.
   * Returns an unsubscribe cleanup function.
   */
  subscribeToConversation(conversationId, onNewMessage) {
    if (!isSupabaseConfigured || !conversationId) {
      return () => {};
    }

    const channel = supabase
      .channel(`conversation-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (onNewMessage) onNewMessage(mapMessageRow(payload.new));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
