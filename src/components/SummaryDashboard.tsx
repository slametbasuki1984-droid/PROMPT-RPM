import React, { useState } from 'react';
import { Receipt, PersonSummary } from '../types';
import { calculatePersonSummaries, calculateSubtotal, formatCurrency, getUnassignedItems } from '../utils/billCalculator';
import {
  PieChart,
  Copy,
  Check,
  Share2,
  AlertTriangle,
  Receipt as ReceiptIcon,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Info,
  Send,
  Sparkles,
} from 'lucide-react';

interface SummaryDashboardProps {
  receipt: Receipt;
  knownPeople: string[];
  personColors: Record<string, string>;
}

export const SummaryDashboard: React.FC<SummaryDashboardProps> = ({
  receipt,
  knownPeople,
  personColors,
}) => {
  const [copied, setCopied] = useState(false);
  const [expandedPerson, setExpandedPerson] = useState<string | null>(null);

  const subtotal = calculateSubtotal(receipt.items);
  const totalBill = subtotal + receipt.tax + receipt.tip;
  const unassignedItems = getUnassignedItems(receipt.items);
  const unassignedTotal = unassignedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const personSummaries = calculatePersonSummaries(receipt, knownPeople);

  const totalAssignedSubtotal = personSummaries.reduce((sum, p) => sum + p.subtotal, 0);
  const totalAssignedOwed = personSummaries.reduce((sum, p) => sum + p.totalOwed, 0);

  // Format text summary for copying to clipboard
  const generateShareableText = () => {
    let text = `🧾 ${receipt.merchantName || 'Bill Split Summary'}\n`;
    text += `Date: ${receipt.date || new Date().toLocaleDateString()}\n`;
    text += `Total Bill: ${formatCurrency(totalBill)} (Tax: ${formatCurrency(receipt.tax)}, Tip: ${formatCurrency(receipt.tip)})\n`;
    text += `-------------------------------------------\n\n`;

    personSummaries.forEach((p) => {
      text += `👤 ${p.name.toUpperCase()} - ${formatCurrency(p.totalOwed)}\n`;
      text += `   Subtotal: ${formatCurrency(p.subtotal)} | Tax: ${formatCurrency(p.taxShare)} | Tip: ${formatCurrency(p.tipShare)}\n`;
      if (p.assignedItems.length > 0) {
        text += `   Items:\n`;
        p.assignedItems.forEach(({ item, shareCount, shareCost }) => {
          const shareLabel = shareCount > 1 ? ` (${shareCount}-way split)` : '';
          text += `     • ${item.name}${shareLabel}: ${formatCurrency(shareCost)}\n`;
        });
      } else {
        text += `   (No items assigned)\n`;
      }
      text += `\n`;
    });

    if (unassignedItems.length > 0) {
      text += `⚠️ Unassigned Items (${formatCurrency(unassignedTotal)}):\n`;
      unassignedItems.forEach((item) => {
        text += `   • ${item.name} (${formatCurrency(item.price * item.quantity)})\n`;
      });
    }

    text += `\nSplit using SplitWise AI ✨`;
    return text;
  };

  const handleCopySummary = () => {
    const text = generateShareableText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-4">
      {/* Summary Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base">Real-Time Cost Summary</h3>
            <p className="text-xs text-slate-500">
              Tax ({formatCurrency(receipt.tax)}) & Tip ({formatCurrency(receipt.tip)}) split proportionally
            </p>
          </div>
        </div>

        <button
          onClick={handleCopySummary}
          className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 flex items-center space-x-1.5 transition cursor-pointer shadow-2xs"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" />
              <span className="text-emerald-700">Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>Copy Breakdown</span>
            </>
          )}
        </button>
      </div>

      {/* Bill Overview Cards */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-medium text-slate-500">Total Bill</div>
          <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
            {formatCurrency(totalBill)}
          </div>
        </div>

        <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-medium text-emerald-600">Total Split</div>
          <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
            {formatCurrency(totalAssignedOwed)}
          </div>
        </div>

        <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-medium text-amber-600">Unassigned</div>
          <div className="text-base font-bold font-mono text-amber-700 mt-0.5">
            {formatCurrency(unassignedTotal)}
          </div>
        </div>
      </div>

      {/* Unassigned Warning Card */}
      {unassignedItems.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">
              {unassignedItems.length} item(s) unassigned ({formatCurrency(unassignedTotal)} subtotal):
            </span>
            <div className="mt-1 flex flex-wrap gap-1">
              {unassignedItems.map((item) => (
                <span
                  key={item.id}
                  className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[11px] font-medium"
                >
                  {item.name} ({formatCurrency(item.price * item.quantity)})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Individual Person Summary Cards */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
          Individual Balances
        </h4>

        {personSummaries.map((person, idx) => {
          const isExpanded = expandedPerson === person.name;
          const color = person.color || '#64748B';

          return (
            <div
              key={person.name}
              className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden transition-all hover:border-slate-300"
            >
              {/* Card Header Row */}
              <div
                onClick={() => setExpandedPerson(isExpanded ? null : person.name)}
                className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition"
              >
                <div className="flex items-center space-x-3 min-w-0 pr-2">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-2xs flex-shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    {person.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-800 text-sm truncate">
                        {person.name}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                        {person.assignedItems.length} items
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-28 bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, person.percentageOfSubtotal)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 flex-shrink-0">
                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-900 text-base">
                      {formatCurrency(person.totalOwed)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Sub: {formatCurrency(person.subtotal)}
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Detailed Breakdown Drawer */}
              {isExpanded && (
                <div className="px-3.5 pb-3.5 pt-2 bg-slate-50 border-t border-slate-100 text-xs space-y-2">
                  <div className="font-semibold text-slate-700 text-[11px] uppercase tracking-wider">
                    Itemized Cost Breakdown:
                  </div>

                  {person.assignedItems.length > 0 ? (
                    <div className="space-y-1.5 bg-white p-2.5 rounded-lg border border-slate-200">
                      {person.assignedItems.map(({ item, shareCount, shareCost }) => (
                        <div
                          key={item.id}
                          className="flex justify-between items-center text-slate-700 text-xs"
                        >
                          <span className="truncate pr-2">
                            {item.name}
                            {shareCount > 1 && (
                              <span className="text-[10px] text-slate-400 font-mono ml-1">
                                (1/{shareCount} share)
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-medium text-slate-900">
                            {formatCurrency(shareCost)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic">No items assigned yet.</p>
                  )}

                  {/* Math Formula Breakdown */}
                  <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-600 space-y-1 font-mono bg-indigo-50/50 p-2 rounded-lg border border-indigo-100">
                    <div className="flex justify-between">
                      <span>Items Subtotal:</span>
                      <span>{formatCurrency(person.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-indigo-700">
                      <span>Proportional Tax Share:</span>
                      <span>+{formatCurrency(person.taxShare)}</span>
                    </div>
                    <div className="flex justify-between text-indigo-700">
                      <span>Proportional Tip Share:</span>
                      <span>+{formatCurrency(person.tipShare)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-indigo-200 text-xs">
                      <span>Total Owed by {person.name}:</span>
                      <span className="text-emerald-700">{formatCurrency(person.totalOwed)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
