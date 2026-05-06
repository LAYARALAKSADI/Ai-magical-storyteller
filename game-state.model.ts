export interface StoryEntry {
  type: 'dm' | 'player';
  text: string;
}

export interface InventoryItem {
  name: string;
  quantity: number;
}