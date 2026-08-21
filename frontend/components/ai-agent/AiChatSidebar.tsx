'use client';

import React, { useState } from 'react';
import { ChatMessage } from '@/types/claim';
import { postAiChat } from '@/lib/api';
import { UI_TEXT } from '@/lib/constants/claims';

interface AiChatSidebarProps {
  claimId: string;
  claimantName: string;
}

export default function AiChatSidebar({ claimId, claimantName }: AiChatSidebarProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'AI',
      text: `Hello Officer. Claim ${claimId} (${claimantName}) is loaded. Ask any question regarding fraud evidence or repair cost estimates.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'USER',
      text: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await postAiChat(claimId, userMsg.text);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'AI',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col h-[600px] overflow-hidden">
      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold">{UI_TEXT.agentTitle}</h4>
          <p className="text-[10px] text-slate-400">{UI_TEXT.agentSubtitle}</p>
        </div>
        <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
          Ready
        </span>
      </div>

      <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50 text-xs font-medium">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[88%] p-3 rounded-lg ${
              msg.sender === 'USER' ? 'bg-slate-900 text-white' : 'bg-white text-slate-800 border border-slate-200 shadow-2xs'
            }`}>
              <p className="leading-relaxed">{msg.text}</p>
              <span className={`text-[9px] block mt-1 text-right ${msg.sender === 'USER' ? 'text-slate-400' : 'text-slate-400'}`}>
                {msg.timestamp}
              </span>
            </div>
          </div>
        ))}
        {loading && <div className="text-slate-400 text-xs italic">Analyzing evidence...</div>}
      </div>

      <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask AI assistant about evidence..."
          className="flex-1 text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 font-medium"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
