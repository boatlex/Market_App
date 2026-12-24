import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from '../sockets/sockets';
import { api } from '../lib/api';
import { Message } from '../types';

export const useRealTimeMessages = (activeChatUserId: string) => {
  const queryClient = useQueryClient();
  const [isPeerTyping, setIsPeerTyping] = useState(false);

  useEffect(() => {
    setIsPeerTyping(false);
    if (!activeChatUserId) return;

    let attachedSocket: any = null;

    const handleNewMessage = (newMessage: Message) => {
      const incomingSenderId =
        typeof newMessage.senderId === 'object' && newMessage.senderId !== null
          ? String((newMessage.senderId as any)._id || (newMessage.senderId as any).id)
          : String(newMessage.senderId);

      const incomingReceiverId =
        typeof (newMessage as any).receiverId === 'object' && (newMessage as any).receiverId !== null
          ? String((newMessage as any).receiverId._id || (newMessage as any).receiverId.id)
          : String((newMessage as any).receiverId || '');

      if (incomingSenderId === String(activeChatUserId)) {
        queryClient.setQueryData<Message[]>(
          ['messages', activeChatUserId],
          (oldMessages) => {
            if (!oldMessages) return [{ ...newMessage, read: true }];
            if (oldMessages.some((msg) => String(msg._id) === String(newMessage._id))) {
              return oldMessages;
            }
            return [...oldMessages, { ...newMessage, read: true }];
          }
        );

        setIsPeerTyping(false);

        // Immediately mark as read so sender receives `messagesRead` double ticks
        api.patch(`/messages/read/${activeChatUserId}`).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
      } else if (incomingReceiverId === String(activeChatUserId)) {
        // Sync if message was sent from another logged-in device (Web <-> Mobile)
        queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
      }

      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    const handleMessagesRead = (data: { readerId: string }) => {
      if (String(data.readerId) === String(activeChatUserId)) {
        queryClient.setQueryData<Message[]>(
          ['messages', activeChatUserId],
          (oldMessages) =>
            oldMessages ? oldMessages.map((msg) => ({ ...msg, read: true })) : []
        );
        queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      }
    };

    const handleDisplayTyping = (data: { senderId: string }) => {
      if (String(data.senderId) === String(activeChatUserId)) {
        setIsPeerTyping(true);
      }
    };

    const handleHideTyping = (data: { senderId: string }) => {
      if (String(data.senderId) === String(activeChatUserId)) {
        setIsPeerTyping(false);
      }
    };

    const handleMessageDeleted = (data: { messageId: string; senderId: string }) => {
      if (String(data.senderId) === String(activeChatUserId)) {
        queryClient.setQueryData<Message[]>(
          ['messages', activeChatUserId],
          (oldMessages) =>
            oldMessages
              ? oldMessages.filter((msg) => String(msg._id) !== String(data.messageId))
              : []
        );
        queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      }
    };

    const handleSocketDisconnect = () => {
      setIsPeerTyping(false);
    };

    const handleSocketReconnect = () => {
      setIsPeerTyping(false);
      queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    const bindListeners = (sock: any) => {
      sock.on('messagesRead', handleMessagesRead);
      sock.on('newMessage', handleNewMessage);
      sock.on('messageDeleted', handleMessageDeleted);
      sock.on('displayTyping', handleDisplayTyping);
      sock.on('hideTyping', handleHideTyping);
      sock.on('disconnect', handleSocketDisconnect);
      sock.on('connect', handleSocketReconnect);
    };

    const unbindListeners = (sock: any) => {
      sock.off('newMessage', handleNewMessage);
      sock.off('messageDeleted', handleMessageDeleted);
      sock.off('displayTyping', handleDisplayTyping);
      sock.off('hideTyping', handleHideTyping);
      sock.off('messagesRead', handleMessagesRead);
      sock.off('disconnect', handleSocketDisconnect);
      sock.off('connect', handleSocketReconnect);
    };

    const tryAttach = () => {
      const socketInstance = getSocket();
      const sock = socketInstance?.socket || socketInstance;
      if (sock && sock !== attachedSocket) {
        if (attachedSocket) {
          unbindListeners(attachedSocket);
        }
        attachedSocket = sock;
        bindListeners(sock);
        return true;
      }
      return Boolean(attachedSocket);
    };

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    if (!tryAttach()) {
      pollTimer = setInterval(() => {
        if (tryAttach() && pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
      }, 300);
    }

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      if (attachedSocket) {
        unbindListeners(attachedSocket);
      }
    };
  }, [activeChatUserId, queryClient]);

  return { isPeerTyping };
};



// import { useEffect, useState } from 'react';
// import { useQueryClient } from '@tanstack/react-query';
// import { getSocket } from '../sockets/sockets';
// import { api } from '../lib/api';
// import { Message } from '../types';

// export const useRealTimeMessages = (activeChatUserId: string) => {
//   const queryClient = useQueryClient();
//   const [isPeerTyping, setIsPeerTyping] = useState(false);

//   useEffect(() => {
//     setIsPeerTyping(false);
//     if (!activeChatUserId) return;

//     let attachedSocket: any = null;

//     const handleNewMessage = (newMessage: Message) => {
//       const incomingSenderId =
//         typeof newMessage.senderId === 'object' && newMessage.senderId !== null
//           ? String((newMessage.senderId as any)._id || (newMessage.senderId as any).id)
//           : String(newMessage.senderId);

//       if (incomingSenderId === String(activeChatUserId)) {
//         queryClient.setQueryData<Message[]>(
//           ['messages', activeChatUserId],
//           (oldMessages) => {
//             if (!oldMessages) return [{ ...newMessage, read: true }];
//             if (oldMessages.some((msg) => String(msg._id) === String(newMessage._id))) {
//               return oldMessages;
//             }
//             return [...oldMessages, { ...newMessage, read: true }];
//           }
//         );

//         setIsPeerTyping(false);

//         // Immediately mark as read so sender receives `messagesRead` double ticks
//         api.patch(`/messages/read/${activeChatUserId}`).catch(() => {});
//         queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
//       }

//       queryClient.invalidateQueries({ queryKey: ['conversations'] });
//     };

//     const handleMessagesRead = (data: { readerId: string }) => {
//       if (String(data.readerId) === String(activeChatUserId)) {
//         queryClient.setQueryData<Message[]>(
//           ['messages', activeChatUserId],
//           (oldMessages) =>
//             oldMessages ? oldMessages.map((msg) => ({ ...msg, read: true })) : []
//         );
//         queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
//         queryClient.invalidateQueries({ queryKey: ['conversations'] });
//       }
//     };

//     const handleDisplayTyping = (data: { senderId: string }) => {
//       if (String(data.senderId) === String(activeChatUserId)) {
//         setIsPeerTyping(true);
//       }
//     };

//     const handleHideTyping = (data: { senderId: string }) => {
//       if (String(data.senderId) === String(activeChatUserId)) {
//         setIsPeerTyping(false);
//       }
//     };

//     const handleMessageDeleted = (data: { messageId: string; senderId: string }) => {
//       if (String(data.senderId) === String(activeChatUserId)) {
//         queryClient.setQueryData<Message[]>(
//           ['messages', activeChatUserId],
//           (oldMessages) =>
//             oldMessages
//               ? oldMessages.filter((msg) => String(msg._id) !== String(data.messageId))
//               : []
//         );
//         queryClient.invalidateQueries({ queryKey: ['messages', activeChatUserId] });
//         queryClient.invalidateQueries({ queryKey: ['conversations'] });
//       }
//     };

//     const bindListeners = (sock: any) => {
//       sock.on('messagesRead', handleMessagesRead);
//       sock.on('newMessage', handleNewMessage);
//       sock.on('messageDeleted', handleMessageDeleted);
//       sock.on('displayTyping', handleDisplayTyping);
//       sock.on('hideTyping', handleHideTyping);
//     };

//     const unbindListeners = (sock: any) => {
//       sock.off('newMessage', handleNewMessage);
//       sock.off('messageDeleted', handleMessageDeleted);
//       sock.off('displayTyping', handleDisplayTyping);
//       sock.off('hideTyping', handleHideTyping);
//       sock.off('messagesRead', handleMessagesRead);
//     };

//     const tryAttach = () => {
//       const socketInstance = getSocket();
//       const sock = socketInstance?.socket || socketInstance;
//       if (sock) {
//         attachedSocket = sock;
//         bindListeners(sock);
//         return true;
//       }
//       return false;
//     };

//     let pollTimer: ReturnType<typeof setInterval> | null = null;
//     if (!tryAttach()) {
//       pollTimer = setInterval(() => {
//         if (tryAttach() && pollTimer) {
//           clearInterval(pollTimer);
//           pollTimer = null;
//         }
//       }, 300);
//     }

//     return () => {
//       if (pollTimer) clearInterval(pollTimer);
//       if (attachedSocket) {
//         unbindListeners(attachedSocket);
//       }
//     };
//   }, [activeChatUserId, queryClient]);

//   return { isPeerTyping };
// };

