import { Receipt, PersonSummary, ReceiptItem } from '../types';
import { PERSON_COLORS } from '../sampleData';

export function calculateSubtotal(items: ReceiptItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function getColorForPerson(index: number): string {
  return PERSON_COLORS[index % PERSON_COLORS.length];
}

export function calculatePersonSummaries(
  receipt: Receipt,
  knownPeople: string[]
): PersonSummary[] {
  const calculatedSubtotal = calculateSubtotal(receipt.items);
  const effectiveSubtotal = calculatedSubtotal > 0 ? calculatedSubtotal : (receipt.subtotal || 1);

  // Map to track data for each person
  const personMap = new Map<
    string,
    {
      assignedItems: { item: ReceiptItem; shareCount: number; shareCost: number }[];
      subtotal: number;
    }
  >();

  // Ensure all known people are in the map
  knownPeople.forEach((person) => {
    personMap.set(person, { assignedItems: [], subtotal: 0 });
  });

  // Calculate item shares
  receipt.items.forEach((item) => {
    const totalItemCost = item.price * item.quantity;
    const assignees = item.assignedTo || [];

    if (assignees.length > 0) {
      const shareCost = totalItemCost / assignees.length;

      assignees.forEach((personName) => {
        if (!personMap.has(personName)) {
          personMap.set(personName, { assignedItems: [], subtotal: 0 });
        }
        const record = personMap.get(personName)!;
        record.assignedItems.push({
          item,
          shareCount: assignees.length,
          shareCost,
        });
        record.subtotal += shareCost;
      });
    }
  });

  // Convert map to list and compute proportional tax and tip
  const result: PersonSummary[] = [];
  const peopleList = Array.from(personMap.keys());

  peopleList.forEach((personName, index) => {
    const record = personMap.get(personName)!;
    const personSubtotal = record.subtotal;

    // Proportional calculation: ratio based on total receipt subtotal
    const ratio = effectiveSubtotal > 0 ? personSubtotal / effectiveSubtotal : 0;
    const taxShare = ratio * (receipt.tax || 0);
    const tipShare = ratio * (receipt.tip || 0);
    const totalOwed = personSubtotal + taxShare + tipShare;
    const percentageOfSubtotal = effectiveSubtotal > 0 ? (personSubtotal / effectiveSubtotal) * 100 : 0;

    result.push({
      name: personName,
      assignedItems: record.assignedItems,
      subtotal: personSubtotal,
      taxShare,
      tipShare,
      totalOwed,
      percentageOfSubtotal,
      color: getColorForPerson(index),
    });
  });

  // Sort by total owed descending, but keep people with $0 at the end
  return result.sort((a, b) => b.totalOwed - a.totalOwed);
}

export function getUnassignedItems(items: ReceiptItem[]): ReceiptItem[] {
  return items.filter((item) => !item.assignedTo || item.assignedTo.length === 0);
}

export function formatCurrency(amount: number, symbol = '$'): string {
  return `${symbol}${Math.max(0, amount).toFixed(2)}`;
}
