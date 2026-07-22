export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  assignedTo: string[];
}

export interface Receipt {
  merchantName: string;
  date?: string;
  items: ReceiptItem[];
  tax: number;
  tip: number;
  discount?: number;
  subtotal: number;
  total: number;
  currency: string;
  imageUrl?: string;
}

export interface PersonItemShare {
  item: ReceiptItem;
  shareCount: number;
  shareCost: number;
}

export interface PersonSummary {
  name: string;
  assignedItems: PersonItemShare[];
  subtotal: number;
  taxShare: number;
  tipShare: number;
  totalOwed: number;
  percentageOfSubtotal: number;
  color: string;
}

export interface CommandActionSummary {
  assigned?: { itemName: string; people: string[] }[];
  unassigned?: { itemName: string; people: string[] }[];
  taxTipChange?: string;
  newPeople?: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  actionSummary?: CommandActionSummary;
}

export interface SampleReceipt {
  id: string;
  name: string;
  category: string;
  merchantName: string;
  date: string;
  currency: string;
  items: { name: string; price: number; quantity: number }[];
  tax: number;
  tip: number;
  imageUrl?: string;
}
