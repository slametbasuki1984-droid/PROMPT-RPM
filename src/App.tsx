import React, { useState } from 'react';
import { Receipt, ChatMessage, SampleReceipt, ReceiptItem } from './types';
import { SAMPLE_RECEIPTS, INITIAL_PEOPLE, PERSON_COLORS } from './sampleData';
import { calculateSubtotal, getColorForPerson } from './utils/billCalculator';
import { ReceiptPane } from './components/ReceiptPane';
import { ChatPane } from './components/ChatPane';
import { SummaryDashboard } from './components/SummaryDashboard';
import {
  Sparkles,
  Receipt as ReceiptIcon,
  MessageSquare,
  PieChart,
  RefreshCw,
  Github,
  HelpCircle,
} from 'lucide-react';

export default function App() {
  // Initial default receipt: Taco Cantina Dinner
  const initialSample = SAMPLE_RECEIPTS[0];

  const createReceiptFromSample = (sample: SampleReceipt): Receipt => {
    const items: ReceiptItem[] = sample.items.map((item, idx) => ({
      id: `item-${idx}-${Date.now()}`,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      assignedTo: [],
    }));

    // Pre-assign a couple of items for quick interactive demonstration
    if (items.length > 0) items[0].assignedTo = ['Sarah', 'Sue']; // Guacamole
    if (items.length > 4) items[4].assignedTo = ['Dhruv']; // Nachos

    const subtotal = calculateSubtotal(items);

    return {
      merchantName: sample.merchantName,
      date: sample.date,
      items,
      tax: sample.tax,
      tip: sample.tip,
      subtotal,
      total: subtotal + sample.tax + sample.tip,
      currency: sample.currency || '$',
    };
  };

  const [receipt, setReceipt] = useState<Receipt>(() =>
    createReceiptFromSample(initialSample)
  );

  const [knownPeople, setKnownPeople] = useState<string[]>(INITIAL_PEOPLE);
  const [isParsing, setIsParsing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Mobile active view tab ('receipt', 'chat', 'summary')
  const [activeMobileTab, setActiveMobileTab] = useState<'receipt' | 'chat' | 'summary'>('receipt');

  // Initial welcome message
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: `👋 Hi! I'm your SplitWise AI assistant. I've loaded the "${receipt.merchantName}" receipt on the left.\n\nTry typing natural instructions like "Dhruv had the nachos", "Sarah and Sue shared the pizza", or "Set tip to 18%"!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Compute color dictionary for known people
  const personColors = knownPeople.reduce<Record<string, string>>((acc, person, idx) => {
    acc[person] = getColorForPerson(idx);
    return acc;
  }, {});

  // Add person handler
  const handleAddPerson = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    if (!knownPeople.includes(clean)) {
      setKnownPeople([...knownPeople, clean]);
    }
  };

  // Reset all assignments
  const handleResetAssignments = () => {
    const resetItems = receipt.items.map((item) => ({
      ...item,
      assignedTo: [],
    }));
    setReceipt({
      ...receipt,
      items: resetItems,
    });

    const sysMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'assistant',
      text: '🔄 All item assignments have been reset. Ready for new split commands!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, sysMsg]);
  };

  // Select sample receipt
  const handleSelectSampleReceipt = (sample: SampleReceipt) => {
    const newReceipt = createReceiptFromSample(sample);
    setReceipt(newReceipt);

    const sysMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'assistant',
      text: `📋 Loaded receipt for "${sample.merchantName}". You can assign items now by typing in chat!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, sysMsg]);
  };

  // Parse receipt image with Gemini Vision
  const handleParseReceiptImage = async (base64Image: string, mimeType: string) => {
    setIsParsing(true);
    try {
      const res = await fetch('/api/parse-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Image, mimeType }),
      });

      const data = await res.json();
      if (data.success && data.receipt) {
        const parsed = data.receipt;
        const newItems: ReceiptItem[] = (parsed.items || []).map((item: any, idx: number) => ({
          id: `item-parsed-${idx}-${Date.now()}`,
          name: item.name || `Item ${idx + 1}`,
          price: typeof item.price === 'number' ? item.price : parseFloat(item.price) || 0,
          quantity: item.quantity || 1,
          assignedTo: [],
        }));

        const subtotal = calculateSubtotal(newItems);
        const tax = typeof parsed.tax === 'number' ? parsed.tax : 0;
        const tip = typeof parsed.tip === 'number' ? parsed.tip : 0;

        setReceipt({
          merchantName: parsed.merchantName || 'Scanned Receipt',
          date: parsed.date || new Date().toLocaleDateString(),
          items: newItems,
          tax,
          tip,
          subtotal,
          total: subtotal + tax + tip,
          currency: parsed.currency || '$',
        });

        const successMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: `✨ Successfully scanned receipt for "${parsed.merchantName || 'Scanned Receipt'}"! Extracted ${newItems.length} items totaling $${(subtotal + tax + tip).toFixed(2)}. Who had what?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, successMsg]);
      } else {
        throw new Error(data.error || 'Failed to parse receipt');
      }
    } catch (err: any) {
      console.error('Error in handleParseReceiptImage:', err);
      const errorMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: `⚠️ Could not parse the image (${err.message || 'Error'}). You can manually edit the current receipt or pick a sample receipt above.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsParsing(false);
    }
  };

  // Process natural language command in chat
  const handleSendMessage = async (userText: string) => {
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      const res = await fetch('/api/process-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          receipt,
          people: knownPeople,
          history: messages.slice(-6),
        }),
      });

      const data = await res.json();

      if (data.success) {
        const { explanation, updatedAssignments, newPeople, updatedTax, updatedTip } = data;

        // 1. Add any new people introduced
        let currentPeopleList = [...knownPeople];
        if (newPeople && Array.isArray(newPeople) && newPeople.length > 0) {
          const addedPeople = newPeople.filter(
            (p: string) => p && !currentPeopleList.includes(p)
          );
          if (addedPeople.length > 0) {
            currentPeopleList = [...currentPeopleList, ...addedPeople];
            setKnownPeople(currentPeopleList);
          }
        }

        // 2. Apply updated item assignments
        let updatedItems = [...receipt.items];

        if (updatedAssignments && Array.isArray(updatedAssignments)) {
          updatedAssignments.forEach((update: { itemId: string; assignedTo: string[] }) => {
            updatedItems = updatedItems.map((item) => {
              if (item.id === update.itemId) {
                return {
                  ...item,
                  assignedTo: Array.from(new Set(update.assignedTo || [])),
                };
              }
              return item;
            });
          });
        }

        // 3. Update tax/tip if specified
        const newTax = typeof updatedTax === 'number' ? updatedTax : receipt.tax;
        const newTip = typeof updatedTip === 'number' ? updatedTip : receipt.tip;
        const newSubtotal = calculateSubtotal(updatedItems);

        setReceipt({
          ...receipt,
          items: updatedItems,
          tax: newTax,
          tip: newTip,
          subtotal: newSubtotal,
          total: newSubtotal + newTax + newTip,
        });

        // 4. Append assistant response
        const assistantMsg: ChatMessage = {
          id: `msg-resp-${Date.now()}`,
          sender: 'assistant',
          text: explanation || 'Done! I updated the bill assignments.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actionSummary: {
            newPeople: newPeople || [],
            taxTipChange:
              updatedTax !== null || updatedTip !== null
                ? `Updated Tax: $${newTax.toFixed(2)}, Tip: $${newTip.toFixed(2)}`
                : undefined,
          },
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(data.error || 'Failed to process command');
      }
    } catch (err: any) {
      console.error('Error processing command:', err);
      const fallbackMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        sender: 'assistant',
        text: `I had trouble interpreting that. Try simpler phrasing like "Dhruv had nachos" or "Sarah & Sue shared pizza".`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 font-sans text-slate-800 antialiased overflow-hidden">
      {/* Top Application Bar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white px-4 py-2.5 flex items-center justify-between z-20 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center text-white shadow-md font-bold">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight flex items-center space-x-2">
              <span>SplitWise AI</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                Live Receipt Splitter
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              AI-Parsed Receipt & Natural Language Bill Splitter
            </p>
          </div>
        </div>

        {/* Desktop Header Info */}
        <div className="flex items-center space-x-3 text-xs">
          <div className="hidden md:flex items-center space-x-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="text-slate-300 font-medium">Gemini 3.6 Multimodal Active</span>
          </div>
        </div>
      </header>

      {/* Mobile Screen Tab Switcher */}
      <div className="md:hidden bg-slate-800 text-slate-300 px-2 py-1.5 border-b border-slate-700 flex justify-around text-xs font-medium flex-shrink-0">
        <button
          onClick={() => setActiveMobileTab('receipt')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg transition ${
            activeMobileTab === 'receipt'
              ? 'bg-emerald-600 text-white font-semibold'
              : 'hover:bg-slate-700'
          }`}
        >
          <ReceiptIcon className="w-3.5 h-3.5" />
          <span>Receipt</span>
        </button>
        <button
          onClick={() => setActiveMobileTab('chat')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg transition ${
            activeMobileTab === 'chat'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'hover:bg-slate-700'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>AI Chat</span>
        </button>
        <button
          onClick={() => setActiveMobileTab('summary')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg transition ${
            activeMobileTab === 'summary'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'hover:bg-slate-700'
          }`}
        >
          <PieChart className="w-3.5 h-3.5" />
          <span>Balances</span>
        </button>
      </div>

      {/* Main Split-Screen Layout */}
      <main className="flex-1 min-h-0 relative flex flex-col md:flex-row overflow-hidden bg-slate-100">
        {/* LEFT PANE: Receipt Details (50% on desktop) */}
        <div
          className={`w-full md:w-1/2 h-full flex-col ${
            activeMobileTab === 'receipt' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <ReceiptPane
            receipt={receipt}
            onUpdateReceipt={setReceipt}
            knownPeople={knownPeople}
            onAddPerson={handleAddPerson}
            personColors={personColors}
            isParsing={isParsing}
            onParseReceiptImage={handleParseReceiptImage}
            onSelectSampleReceipt={handleSelectSampleReceipt}
          />
        </div>

        {/* RIGHT PANE: Smart Chat Interface & Real-Time Summary (50% on desktop) */}
        <div
          className={`w-full md:w-1/2 h-full flex-col border-l border-slate-200 bg-white ${
            activeMobileTab !== 'receipt' ? 'flex' : 'hidden md:flex'
          }`}
        >
          {/* On Mobile, toggle between Chat or Summary based on activeMobileTab */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div
              className={`flex-1 min-h-0 ${
                activeMobileTab === 'summary' ? 'hidden md:flex' : 'flex'
              }`}
            >
              <ChatPane
                messages={messages}
                onSendMessage={handleSendMessage}
                isProcessing={isProcessing}
                knownPeople={knownPeople}
                personColors={personColors}
                receipt={receipt}
                onResetAssignments={handleResetAssignments}
              />
            </div>

            {/* Real-time Summary Dashboard Section */}
            <div
              className={`max-h-[50%] overflow-y-auto border-t border-slate-200 bg-slate-50 ${
                activeMobileTab === 'chat' ? 'hidden md:block' : 'block'
              }`}
            >
              <SummaryDashboard
                receipt={receipt}
                knownPeople={knownPeople}
                personColors={personColors}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
