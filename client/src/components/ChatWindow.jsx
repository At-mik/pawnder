import { format } from 'date-fns';

const ChatWindow = ({ messages, currentUserId }) => {
  return (
    <div className="card-soft flex h-[58vh] flex-col gap-2 overflow-y-auto p-3">
      {messages.map((message) => {
        const mine = Number(message.sender_id) === Number(currentUserId);

        return (
          <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                mine ? 'bg-primary text-white' : 'bg-slate-100 text-slateink'
              }`}
            >
              {!mine && <p className="mb-1 text-[10px] font-bold text-slate-500">{message.sender_name}</p>}
              <p>{message.message}</p>
              <p className={`mt-1 text-[10px] ${mine ? 'text-blue-100' : 'text-slate-500'}`}>
                {format(new Date(message.created_at), 'HH:mm')}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChatWindow;
