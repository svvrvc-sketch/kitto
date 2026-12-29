/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { durationText } from '@/lib/exchangeDuration';
import {supabase,isSupabaseConfigured} from '@/lib/supabase'
import { useBlocks } from '@/components/Trust';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Book } from '@/types/book';
import { ChatThread, ChatMessage, BookMiniMeta } from '@/types/chat';
import { mapRowToChat, chatsService, booksService, exchangeTransactionsService, STORAGE_CHATS_KEY } from '@/services/db';
import { useAuth } from './AuthContext';

interface ChatContextType {
  threads: ChatThread[];
  conversations: ChatThread[]; // alias for backward compatibility
  activeThreadId: string | null;
  activeConversationId: string | null; // alias
  isLoading: boolean;
  setActiveThreadId: (id: string | null) => void;
  setActiveConversationId: (id: string | null) => void; // alias
  getMessages: (threadId: string) => ChatMessage[];
  startConversation: (book: Book, initialMessage?: string) => string;
  changeMessage: (threadId:string,id:string,text:string|null)=>Promise<void>;
  sendMessage: (threadId: string, text: string, replyTo?: string) => void;
  sendExchangeProposal: (
    threadId: string,
    offeredBook: BookMiniMeta,
    requestedBook: BookMiniMeta,
    targetOwnerId?: string,
    customProposalId?: string,
    swapAgreementType?: 'permanent' | 'temporary'
  ) => void;
  updateProposalStatus: (
    threadId: string,
    proposalId: string,
    status: 'accepted' | 'declined' | 'completed'
  ) => Promise<void>;
  markAsRead: (threadId: string) => void;
  deleteThread: (ids: string[]) => Promise<void>;
  clearAllChats: () => void;
  totalUnreadCount: number;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const blocked = useBlocks();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load threads from chatsService (Supabase with localStorage fallback)
  useEffect(() => {
    let isMounted = true;
    setThreads([]);
    setActiveThreadId(null);
    if (!user?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    chatsService
      .getChats(user?.id)
      .then((loaded) => {
        if (isMounted) {
          setThreads(loaded);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load chats:', err);
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  // Real-time subscription to cloud messages & chats
  useEffect(() => {
    if (!user?.id) return;

    const unsubscribe = chatsService.subscribeToChats(user.id, (payload) => {
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        const updatedRow = payload.new;
        if (updatedRow && updatedRow.id) {
          // Re-fetch threads from service to maintain clean state
          chatsService.getChats(user.id).then((fresh) => {
            setThreads(fresh);
          });
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user?.id]);

  const persistThreads = (updated: ChatThread[]) => {
    setThreads(updated);
    try {
      if (!isSupabaseConfigured) localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to persist chats locally:', e);
    }
  };

  const getMessages = (threadId: string): ChatMessage[] => {
    const thread = threads.find((t) => t.id === threadId);
    return thread?.messages || [];
  };

  const markAsRead = useCallback(
    (threadId: string) => {
      setThreads((prev) => {
        let changed = false;
        let targetUpdated: ChatThread | null = null;

        const updated = prev.map((t) => {
          if (t.id === threadId) {
            const hasUnread = t.messages.some((m) => !m.isRead && m.senderId !== user?.id);
            if (hasUnread) {
              changed = true;
              targetUpdated = {
                ...t,
                messages: t.messages.map((m) =>
                  m.senderId !== user?.id ? { ...m, isRead: true } : m
                ),
              };
              return targetUpdated;
            }
          }
          return t;
        });

        if (changed && targetUpdated) {
          try {
            if (!isSupabaseConfigured) localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          chatsService.saveChat(targetUpdated).catch((e) => {
            console.warn('Could not sync read status to cloud:', e);
          });
          return updated;
        }
        return prev;
      });
    },
    [user?.id]
  );

  const justCreated = React.useRef<ChatThread | null>(null);
  const startConversation = (book: Book, initialMessage?: string): string => {
    const currentUserId = user?.id || 'guest_user';
    const currentUserName = user?.name || 'Mehmon kitobxon';
    const ownerId = book.ownerId || `owner_${book.ownerName.toLowerCase().replace(/\s+/g, '_')}`;
    if(blocked.includes(ownerId)) return '';
    const ownerName = book.ownerName;

    // Deterministic thread key: `chat_${bookId}_${initiatorId}`
    const threadId = `chat_${book.id}_${currentUserId}`;

    const existing = threads.find((t) => t.id === threadId);

    const swapLabel =
      book.swapTerm?.durationLabel ||
      (book.swapTerm?.type === 'gift'
        ? "Bepul sovg'a"
        : book.swapTerm?.type === 'temporary'
        ? "2 haftaga o'qishga"
        : 'Doimiy almashuv');

    if (existing) {
      setActiveThreadId(existing.id);
      markAsRead(existing.id);
      return existing.id;
    }

    const newThread: ChatThread = {
      id: threadId,
      bookId: book.id,
      bookTitle: book.title,
      bookCover: book.coverUrl,
      bookSwapLabel: swapLabel,
      ownerId,
      ownerName,
      initiatorId: currentUserId,
      initiatorName: currentUserName,
      messages: initialMessage?.trim() ? [{id:'msg_'+crypto.randomUUID(),senderId:currentUserId,text:initialMessage.trim(),createdAt:new Date().toISOString(),isRead:false}] : [],
      updatedAt: new Date().toISOString(),
      exactLocation: book.location?.addressText || book.exactLocation || 'O‘zbekiston',
    };

    justCreated.current=newThread;
    const updated = [newThread, ...threads];
    persistThreads(updated);
    // A proposal dispatched synchronously includes the new thread in its own write.
    queueMicrotask(()=>{
      if(justCreated.current!==newThread)return;
      justCreated.current=null;
      chatsService.saveChat(newThread).catch((err) => {
      console.warn('Failed to sync new chat thread to cloud:', err);
      });
    });


    setActiveThreadId(threadId);
    return threadId;
  };

  async function changeMessage(threadId:string,id:string,text:string|null) {
    const thread=threads.find(t=>t.id===threadId);
    const original=thread?.messages.find(m=>m.id===id);
    if (!user || !thread || !original || original.senderId!==user.id || original.proposal)
      throw Error('Unavailable');
    if (isSupabaseConfigured) {
      const {data,error}=await supabase.rpc('kitto_change_message',{p_chat:threadId,p_id:id,p_text:text});
      if (error || !Array.isArray(data)) throw Error('Change failed');
      const messages=mapRowToChat({messages:data}).messages;
      setThreads(prev=>prev.map(t=>t.id===threadId ? {...t,messages} : t));
    } else {
      const messages=thread.messages.flatMap(m=>m.id!==id?[m]:text===null?[]:[{...m,text,editedAt:new Date().toISOString()}]);
      persistThreads(threads.map(t=>t.id===threadId?{...t,messages}:t));
    }
  }

  const sendMessage = (threadId: string, text: string, replyTo?: string) => {
    if (!text.trim()) return;

    const currentUserId = user?.id || 'guest_user';

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      senderId: currentUserId,
      ...(replyTo ? { replyTo } : {}),
      text: text.trim(),
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    const targetThread = threads.find((t) => t.id === threadId);
    if (!targetThread) return;

    const updatedTarget: ChatThread = {
      ...targetThread,
      messages: [...targetThread.messages, newMsg],
      updatedAt: new Date().toISOString(),
    };

    const remaining = threads.filter((t) => t.id !== threadId);
    const reordered = [updatedTarget, ...remaining];

    persistThreads(reordered);
    chatsService.saveChat(updatedTarget).catch((err) => {
      console.warn('Failed to sync message to cloud:', err);
    });

  };

  const sendExchangeProposal = (
    threadId: string,
    offeredBook: BookMiniMeta,
    requestedBook: BookMiniMeta,
    targetOwnerId?: string,
    customProposalId?: string,
    swapAgreementType: 'permanent' | 'temporary' = 'permanent'
  ) => {
    const currentUserId = user?.id || 'guest_user';
    const proposalId = customProposalId || `prop_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      senderId: currentUserId,
      senderName: user?.name || 'Kitobxon',
      text: `${user?.name || 'Kitobxon'} ushbu kitobni almashishni taklif qilmoqda (${swapAgreementType === 'temporary' ? 'Vaqtinchalik almashuv · ' + durationText(requestedBook.durationPreset) : 'Doimiy almashish'})`,
      createdAt: new Date().toISOString(),
      isRead: false,
      type: 'exchange_proposal',
      proposal: {
        proposal_id: proposalId,
        offered_book: offeredBook,
        requested_book: requestedBook,
        status: 'pending',
        swap_agreement_type: swapAgreementType,
        target_owner_id: targetOwnerId,
        created_at: new Date().toISOString(),
      },
    };

    const targetThread = threads.find((t) => t.id === threadId) ||
      (justCreated.current?.id===threadId?justCreated.current:null);
    if(justCreated.current?.id===threadId)justCreated.current=null;
    if (!targetThread) return;

    const updatedTarget: ChatThread = {
      ...targetThread,
      messages: [...targetThread.messages, newMsg],
      updatedAt: new Date().toISOString(),
    };

    const remaining = threads.filter((t) => t.id !== threadId);
    const reordered = [updatedTarget, ...remaining];

    persistThreads(reordered);
    chatsService.saveChat(updatedTarget).catch((err) => {
      console.warn('Failed to sync proposal message to cloud:', err);
    });

  };

  const updateProposalStatus = async (
    threadId: string,
    proposalId: string,
    status: 'accepted' | 'declined' | 'completed'
  ) => {
    const targetThread = threads.find((t) => t.id === threadId);
    if (!targetThread) return;

    let targetProposal: any = null;

    const updatedMessages = targetThread.messages.map((m) => {
      if (m.proposal && (m.proposal.proposal_id === proposalId || m.id === proposalId)) {
        targetProposal = m.proposal;
        return {
          ...m,
          proposal: {
            ...m.proposal,
            status,
            responded_at: m.proposal.responded_at || new Date().toISOString(),
            ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
          },
        };
      }
      return m;
    });

    // 1. Synchronize to exchange_transactions table in Supabase & local cache
    await exchangeTransactionsService.updateTransactionStatus(proposalId, status);
    booksService.clearCache();
    // 2. If accepted or completed, update both books in DB and notify UI
    if ((status === 'accepted' || status === 'completed') && targetProposal) {
      const offeredId = targetProposal.offered_book?.id;
      const requestedId = targetProposal.requested_book?.id;
      const isTemporary =
        targetProposal.swap_agreement_type === 'temporary' ||
        targetProposal.offered_book?.type === 'temporary' ||
        targetProposal.requested_book?.type === 'temporary';
      const targetStatus = isTemporary ? 'temporarily_given' : 'swapped';

      if (offeredId) {
        if(!isSupabaseConfigured) booksService.updateBookStatus(offeredId, targetStatus).catch((e) => {
          console.warn('Failed to update offered book status:', e);
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('kitto_book_status_updated', {
              detail: { bookId: offeredId, status: targetStatus },
            })
          );
        }
      }

      if (requestedId) {
        if(!isSupabaseConfigured) booksService.updateBookStatus(requestedId, targetStatus).catch((e) => {
          console.warn('Failed to update requested book status:', e);
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('kitto_book_status_updated', {
              detail: { bookId: requestedId, status: targetStatus },
            })
          );
        }
      }
    }

    const updatedTarget: ChatThread = {
      ...targetThread,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    };

    const remaining = threads.filter((t) => t.id !== threadId);
    const reordered = [updatedTarget, ...remaining];

    persistThreads(reordered);
    await chatsService.saveChat(updatedTarget).catch((err) => {
      console.warn('Failed to sync updated proposal status to cloud:', err);
    });

  };

  async function deleteThread(ids: string[]) {
    if (!user || !ids.length || !ids.every(id=>threads.some(t => t.id === id && (t.ownerId === user.id || t.initiatorId === user.id)))) {
      throw new Error('Chat unavailable');
    }
    await chatsService.deleteChat(ids);
    setThreads(prev => prev.filter(t => !ids.includes(t.id)));
    setActiveThreadId(current => current && ids.includes(current) ? null : current);
  }

  const clearAllChats = useCallback(() => {
    const current = [...threads];
    setThreads([]);
    setActiveThreadId(null);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(STORAGE_CHATS_KEY);
        localStorage.removeItem('bookswap_chats');
      } catch {
        // ignore
      }
    }
    current.forEach((t) => {
      chatsService.deleteChat(t.id).catch(() => {});
    });
  }, [threads]);

  const visible = threads.filter(t=>!blocked.includes(t.ownerId)&&!blocked.includes(t.initiatorId));
  const totalUnreadCount = visible.reduce((acc, t) => {
    const unread = t.messages.filter((m) => !m.isRead && m.senderId !== user?.id).length;
    return acc + unread;
  }, 0);

  return (
    <ChatContext.Provider
      value={{
        threads: visible,
        conversations: visible,
        activeThreadId,
        activeConversationId: activeThreadId,
        isLoading,
        setActiveThreadId,
        setActiveConversationId: setActiveThreadId,
        getMessages,
        startConversation,
        sendMessage,
        changeMessage,
        sendExchangeProposal,
        updateProposalStatus,
        markAsRead,
        deleteThread, clearAllChats,
        totalUnreadCount,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
