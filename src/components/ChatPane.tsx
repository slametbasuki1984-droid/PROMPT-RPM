import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Receipt } from '../types';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Zap,
  RotateCcw,
  MessageSquare,
  Users,
  Lightbulb,
} from 'lucide-react';

interface ChatPaneProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isProcessing: boolean;
  knownPeople: string[];
  personColors: Record<string, string>;
  receipt: Receipt;
  onResetAssignments: () => void;
}

export const ChatPane: React.FC<ChatPaneProps> = ({
  messages,
  onSendMessage,
  isProcessing,
  knownPeople,
  personColors,
  receipt,
  onResetAssignments,
}) => {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    const textToSend = inputText.trim();
    setInputText('');
    onSendMessage(textToSend);
  };

  const handleSuggestionClick = (prompt: string) => {
    if (isProcessing) return;
    onSendMessage(prompt);
  };

  // Generate dynamic contextual prompt suggestions based on current receipt items
  const generateSuggestions = () => {
    const unassigned = receipt.items.filter(
      (i) => !i.assignedTo || i.assignedTo.length === 0
    );
    const p1 = knownPeople[0] || 'Dhruv';
    const p2 = knownPeople[1] || 'Sarah';
    const p3 = knownPeople[2] || 'Sue';

    const suggestions: string[] = [];

    if (unassigned.length > 0) {
      const firstUnassigned = unassigned[0].name;
      const secondUnassigned = unassigned[1]?.name || firstUnassigned;
      suggestions.push(`${p1} had the ${firstUnassigned}`);
      suggestions.push(`${p2} and ${p3} shared the ${secondUnassigned}`);
      suggestions.push(`Everyone shared the ${firstUnassigned}`);
    } else {
      suggestions.push(`${p1} paid for the tip`);
      suggestions.push(`Set tip to 18%`);
      suggestions.push(`Remove ${p2} from ${receipt.items[0]?.name || 'items'}`);
    }

    return suggestions;
  };

  const dynamicSuggestions = generateSuggestions();

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat Header */}
      <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
            <Sparkles className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center space-x-2">
              <span>AI Split Assistant</span>
              <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                Gemini 3.6
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Type commands like "Dhruv had nachos" or "Sarah & Sue shared pizza"
            </p>
          </div>
        </div>

        <button
          onClick={onResetAssignments}
          className="p-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg flex items-center space-x-1 border border-slate-200 cursor-pointer transition"
          title="Reset item assignments"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset Split</span>
        </button>
      </div>

      {/* Group Members Bar */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          <span className="font-medium text-slate-600">Active Group:</span>
        </div>
        <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5">
          {knownPeople.map((person) => {
            const color = personColors[person] || '#64748B';
            return (
              <span
                key={person}
                className="px-2 py-0.5 text-[11px] font-semibold rounded-full text-white shadow-2xs whitespace-nowrap"
                style={{ backgroundColor: color }}
              >
                {person}
              </span>
            );
          })}
        </div>
      </div>

      {/* Messages Scroll Feed */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isSystem = msg.sender === 'system';

          if (isSystem) {
            return (
              <div
                key={msg.id}
                className="my-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-600 space-y-1"
              >
                <div className="font-semibold text-slate-700">{msg.text}</div>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex items-start space-x-2.5 ${
                isUser ? 'flex-row-reverse space-x-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold ${
                  isUser ? 'bg-slate-800' : 'bg-indigo-600 shadow-2xs'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-2xs ${
                  isUser
                    ? 'bg-slate-900 text-white rounded-tr-xs'
                    : 'bg-slate-100 text-slate-800 rounded-tl-xs border border-slate-200'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>

                {/* Action summary badge if available */}
                {msg.actionSummary && (
                  <div className="mt-2 pt-2 border-t border-slate-200/60 text-xs space-y-1">
                    {msg.actionSummary.newPeople && msg.actionSummary.newPeople.length > 0 && (
                      <div className="text-emerald-700 font-medium">
                        Added new member(s): {msg.actionSummary.newPeople.join(', ')}
                      </div>
                    )}
                    {msg.actionSummary.taxTipChange && (
                      <div className="text-indigo-700 font-medium">
                        {msg.actionSummary.taxTipChange}
                      </div>
                    )}
                  </div>
                )}

                <span
                  className={`block text-[10px] mt-1 text-right ${
                    isUser ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {/* Thinking Indicator */}
        {isProcessing && (
          <div className="flex items-center space-x-2 text-indigo-600 text-xs font-medium p-2 bg-indigo-50/60 rounded-xl w-fit border border-indigo-100 animate-pulse">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>AI is interpreting your split command...</span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Suggested Quick Commands */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-1.5">
        <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span>Quick Commands (Click to Send):</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {dynamicSuggestions.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSuggestionClick(prompt)}
              disabled={isProcessing}
              className="px-2.5 py-1 text-xs bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 text-slate-700 rounded-lg border border-slate-200 shadow-2xs transition cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Command Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-slate-200 flex items-center space-x-2"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='e.g. "Dhruv had nachos" or "Sarah & Sue shared pizza"'
            disabled={isProcessing}
            className="w-full pl-3 pr-8 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 placeholder-slate-400"
          />
          <Zap className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
        </div>

        <button
          type="submit"
          disabled={!inputText.trim() || isProcessing}
          className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs flex-shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
