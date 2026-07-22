import React, { useState, useRef } from 'react';
import {
  Receipt,
  ReceiptItem,
  SampleReceipt,
} from '../types';
import { SAMPLE_RECEIPTS } from '../sampleData';
import { calculateSubtotal, formatCurrency, getUnassignedItems } from '../utils/billCalculator';
import {
  Upload,
  Sparkles,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  AlertCircle,
  Receipt as ReceiptIcon,
  DollarSign,
  Percent,
  RefreshCw,
  UserPlus,
} from 'lucide-react';

interface ReceiptPaneProps {
  receipt: Receipt;
  onUpdateReceipt: (updated: Receipt) => void;
  knownPeople: string[];
  onAddPerson: (name: string) => void;
  personColors: Record<string, string>;
  isParsing: boolean;
  onParseReceiptImage: (base64Image: string, mimeType: string) => Promise<void>;
  onSelectSampleReceipt: (sample: SampleReceipt) => void;
}

export const ReceiptPane: React.FC<ReceiptPaneProps> = ({
  receipt,
  onUpdateReceipt,
  knownPeople,
  onAddPerson,
  personColors,
  isParsing,
  onParseReceiptImage,
  onSelectSampleReceipt,
}) => {
  const [editingItem, setEditingItem] = useState<ReceiptItem | null>(null);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');

  const [editingHeader, setEditingHeader] = useState(false);
  const [merchantName, setMerchantName] = useState(receipt.merchantName);

  const [newPersonInput, setNewPersonInput] = useState('');
  const [showAddPersonModal, setShowAddPersonModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const subtotal = calculateSubtotal(receipt.items);
  const unassignedItems = getUnassignedItems(receipt.items);
  const unassignedTotal = unassignedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      onParseReceiptImage(result, file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleTogglePersonOnItem = (itemId: string, personName: string) => {
    const updatedItems = receipt.items.map((item) => {
      if (item.id !== itemId) return item;

      const current = item.assignedTo || [];
      const hasPerson = current.includes(personName);
      const nextAssigned = hasPerson
        ? current.filter((p) => p !== personName)
        : [...current, personName];

      return { ...item, assignedTo: nextAssigned };
    });

    onUpdateReceipt({
      ...receipt,
      items: updatedItems,
    });
  };

  const handleTaxChange = (val: string) => {
    const num = parseFloat(val) || 0;
    onUpdateReceipt({
      ...receipt,
      tax: num,
      total: subtotal + num + receipt.tip,
    });
  };

  const handleTipChange = (val: string) => {
    const num = parseFloat(val) || 0;
    onUpdateReceipt({
      ...receipt,
      tip: num,
      total: subtotal + receipt.tax + num,
    });
  };

  const handleApplyTipPercent = (pct: number) => {
    const calculatedTip = Math.round(((subtotal * pct) / 100) * 100) / 100;
    onUpdateReceipt({
      ...receipt,
      tip: calculatedTip,
      total: subtotal + receipt.tax + calculatedTip,
    });
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemPrice) return;

    const priceNum = parseFloat(newItemPrice) || 0;
    const qtyNum = parseInt(newItemQty, 10) || 1;

    const newItem: ReceiptItem = {
      id: `item-${Date.now()}`,
      name: newItemName.trim(),
      price: priceNum,
      quantity: qtyNum,
      assignedTo: [],
    };

    const newItems = [...receipt.items, newItem];
    const newSubtotal = calculateSubtotal(newItems);

    onUpdateReceipt({
      ...receipt,
      items: newItems,
      subtotal: newSubtotal,
      total: newSubtotal + receipt.tax + receipt.tip,
    });

    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty('1');
    setIsAddingItem(false);
  };

  const handleDeleteItem = (itemId: string) => {
    const newItems = receipt.items.filter((i) => i.id !== itemId);
    const newSubtotal = calculateSubtotal(newItems);
    onUpdateReceipt({
      ...receipt,
      items: newItems,
      subtotal: newSubtotal,
      total: newSubtotal + receipt.tax + receipt.tip,
    });
  };

  const handleSaveHeader = () => {
    onUpdateReceipt({
      ...receipt,
      merchantName: merchantName || 'Receipt',
    });
    setEditingHeader(false);
  };

  const handleAddPersonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPersonInput.trim()) {
      onAddPerson(newPersonInput.trim());
      setNewPersonInput('');
      setShowAddPersonModal(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 border-r border-slate-200 overflow-y-auto">
      {/* Pane Header */}
      <div className="p-4 bg-white border-b border-slate-200 sticky top-0 z-10 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
              <ReceiptIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800 text-base">Receipt Details</h2>
              <p className="text-xs text-slate-500">AI-parsed items & cost distribution</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 flex items-center space-x-1 transition cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />
          </div>
        </div>

        {/* Sample Receipts Quick Selector */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-600 mb-1.5 flex items-center justify-between">
            <span>Or load a sample receipt:</span>
            <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
              Instant Demo
            </span>
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {SAMPLE_RECEIPTS.map((sample) => (
              <button
                key={sample.id}
                onClick={() => onSelectSampleReceipt(sample)}
                className="text-left px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:border-emerald-300 border border-transparent transition cursor-pointer text-xs"
              >
                <div className="font-medium text-slate-800 truncate">{sample.name}</div>
                <div className="text-[10px] text-slate-500">
                  {sample.items.length} items • {sample.currency}
                  {sample.items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(0)}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Parsing Spinner Banner */}
      {isParsing && (
        <div className="m-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-3 text-emerald-800 animate-pulse">
          <RefreshCw className="w-5 h-5 animate-spin text-emerald-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Parsing Receipt Image with Gemini AI...</p>
            <p className="text-xs text-emerald-600">Extracting merchant, items, taxes, and prices.</p>
          </div>
        </div>
      )}

      {/* Receipt Content Body */}
      <div className="p-4 space-y-4">
        {/* Merchant & General Info Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            {editingHeader ? (
              <div className="flex items-center space-x-2 w-full">
                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="px-2 py-1 text-sm font-semibold border border-slate-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  onClick={handleSaveHeader}
                  className="p-1.5 bg-emerald-600 text-white rounded-md hover:bg-emerald-700"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center space-x-2">
                    <span>{receipt.merchantName || 'Receipt'}</span>
                    <button
                      onClick={() => {
                        setMerchantName(receipt.merchantName);
                        setEditingHeader(true);
                      }}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </h3>
                  {receipt.date && (
                    <p className="text-xs text-slate-500">{receipt.date}</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    {receipt.items.length} Items
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Unassigned Warning Banner */}
          {unassignedItems.length > 0 && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between text-amber-800 text-xs">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  <strong>{unassignedItems.length} unassigned items</strong> ({formatCurrency(unassignedTotal)})
                </span>
              </div>
              <span className="text-[11px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                Needs Assignment
              </span>
            </div>
          )}
        </div>

        {/* Known People Filter / Quick Assigner Bar */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700">Group Members:</span>
            <button
              onClick={() => setShowAddPersonModal(true)}
              className="text-xs text-emerald-700 font-medium hover:underline flex items-center space-x-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {knownPeople.map((person) => {
              const color = personColors[person] || '#64748B';
              return (
                <span
                  key={person}
                  className="px-2.5 py-1 text-xs font-semibold rounded-full text-white shadow-2xs flex items-center space-x-1"
                  style={{ backgroundColor: color }}
                >
                  <span>{person}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Modal for adding a person */}
        {showAddPersonModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-5 max-w-xs w-full shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800 text-sm">Add Group Member</h3>
                <button
                  onClick={() => setShowAddPersonModal(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddPersonSubmit} className="space-y-3">
                <input
                  type="text"
                  placeholder="e.g. Alex, Maria, Sam..."
                  value={newPersonInput}
                  onChange={(e) => setNewPersonInput(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <div className="flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPersonModal(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700"
                  >
                    Add Person
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Items List Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Itemized Charges
            </h4>
            <button
              onClick={() => setIsAddingItem(true)}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center space-x-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>

          {/* Add Item Form inline */}
          {isAddingItem && (
            <form
              onSubmit={handleAddItem}
              className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2"
            >
              <div className="font-semibold text-xs text-emerald-900">New Item Details</div>
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Item name (e.g. Tacos)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  required
                  className="col-span-6 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price ($)"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  required
                  className="col-span-3 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                  className="col-span-3 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingItem(false)}
                  className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs bg-emerald-600 text-white rounded-md font-medium hover:bg-emerald-700"
                >
                  Save Item
                </button>
              </div>
            </form>
          )}

          {/* Item Cards */}
          <div className="space-y-2">
            {receipt.items.map((item, index) => {
              const isUnassigned = !item.assignedTo || item.assignedTo.length === 0;
              const totalLinePrice = item.price * item.quantity;

              return (
                <div
                  key={item.id || `item-${index}`}
                  className={`p-3 rounded-xl border transition-all bg-white ${
                    isUnassigned
                      ? 'border-amber-200 shadow-2xs hover:border-amber-300'
                      : 'border-slate-200 shadow-xs hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-800 text-sm truncate">
                          {item.name}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                            x{item.quantity}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.quantity > 1
                          ? `${formatCurrency(item.price)} each`
                          : formatCurrency(item.price)}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {formatCurrency(totalLinePrice)}
                      </span>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="text-slate-300 hover:text-rose-500 p-1 rounded transition cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Assignees Chips & Selector */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-400 mr-1">
                      Split by:
                    </span>

                    {knownPeople.map((person) => {
                      const isAssigned = item.assignedTo?.includes(person);
                      const color = personColors[person] || '#64748B';

                      return (
                        <button
                          key={person}
                          onClick={() => handleTogglePersonOnItem(item.id, person)}
                          className={`px-2 py-0.5 text-xs rounded-full font-medium transition cursor-pointer flex items-center space-x-1 ${
                            isAssigned
                              ? 'text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                          style={{
                            backgroundColor: isAssigned ? color : undefined,
                          }}
                        >
                          {isAssigned && <Check className="w-3 h-3 stroke-[3]" />}
                          <span>{person}</span>
                        </button>
                      );
                    })}

                    {isUnassigned && (
                      <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        Unassigned
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subtotal, Tax & Tip Summary Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Bill Totals & Taxes
          </h4>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal:</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatCurrency(subtotal)}
              </span>
            </div>

            {/* Tax Row */}
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center space-x-1">
                <span>Tax:</span>
              </span>
              <div className="flex items-center space-x-1">
                <span className="text-xs text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={receipt.tax}
                  onChange={(e) => handleTaxChange(e.target.value)}
                  className="w-20 px-2 py-1 text-xs text-right font-mono border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Tip Row */}
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center space-x-1">
                <span>Tip:</span>
              </span>
              <div className="flex items-center space-x-1">
                <span className="text-xs text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={receipt.tip}
                  onChange={(e) => handleTipChange(e.target.value)}
                  className="w-20 px-2 py-1 text-xs text-right font-mono border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Quick Tip Buttons */}
            <div className="flex items-center justify-end space-x-1 pt-1">
              <span className="text-[11px] text-slate-400 mr-1">Quick Tip:</span>
              {[15, 18, 20].map((pct) => (
                <button
                  key={pct}
                  onClick={() => handleApplyTipPercent(pct)}
                  className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-700 rounded transition cursor-pointer"
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-slate-900 font-bold text-base">
              <span>Grand Total:</span>
              <span className="font-mono text-emerald-600 text-lg">
                {formatCurrency(subtotal + receipt.tax + receipt.tip)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
