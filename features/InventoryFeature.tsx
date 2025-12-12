import React, { useState, useRef } from 'react';
import { InventoryItem, Property } from '../types';
import { Search, Plus, Filter, PackageOpen, Camera, Loader2, Image as ImageIcon, Trash2, Save, Lock, Users, Minus, MapPin } from 'lucide-react';
import Modal from '../components/Modal';

interface InventoryFeatureProps {
  items: InventoryItem[];
  currentPropertyId: string;
  onAddItem: (item: InventoryItem) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
}

const CATEGORIES = [
  { id: 'Food', label: 'Food', icon: '🍎' },
  { id: 'Supplies', label: 'Supplies', icon: '🧻' },
  { id: 'Electronics', label: 'Electronics', icon: '💻' },
  { id: 'Tools', label: 'Tools', icon: '🔧' },
  { id: 'Medical', label: 'Medical', icon: '💊' },
  { id: 'Clothing', label: 'Clothing', icon: '👕' },
  { id: 'Furniture', label: 'Furniture', icon: '🪑' },
  { id: 'Documents', label: 'Docs', icon: '📄' },
  { id: 'Other', label: 'Other', icon: '📦' }
];

const InventoryFeature: React.FC<InventoryFeatureProps> = ({ 
  items, 
  currentPropertyId, 
  onAddItem,
  onUpdateItem,
  onDeleteItem
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [viewScope, setViewScope] = useState<'public' | 'private'>('public'); // Toggle Public / My Room
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
      name: '',
      category: 'Supplies',
      quantity: 1,
      location: '',
      imageUrl: '',
      isPrivate: false
  });

  const commonLocations = viewScope === 'public' 
    ? ['Living Room', 'Kitchen', 'Bathroom', 'Garage', 'Storage']
    : ['My Bedroom', 'Desk', 'Wardrobe', 'Nightstand'];

  // Calculate all unique locations currently in use for the active scope + common defaults
  const availableItems = items.filter(i => i.propertyId === currentPropertyId && (viewScope === 'private' ? i.isPrivate : !i.isPrivate));
  const usedLocations = Array.from(new Set(availableItems.map(i => i.location))).filter(Boolean);
  const displayLocations = Array.from(new Set([...commonLocations, ...usedLocations])).sort();
  
  const filteredItems = items.filter(
    item => 
      item.propertyId === currentPropertyId && 
      (viewScope === 'private' ? item.isPrivate : !item.isPrivate) &&
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (!selectedCategory || item.category === selectedCategory) &&
      (!selectedLocation || item.location === selectedLocation)
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setNewItem({ name: '', category: 'Supplies', quantity: 1, location: '', imageUrl: '', isPrivate: viewScope === 'private' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setNewItem({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = () => {
      if (newItem.name && newItem.quantity) {
          const itemData = {
              id: editingId || Date.now().toString(),
              name: newItem.name,
              category: newItem.category!,
              quantity: newItem.quantity,
              location: newItem.location || 'Uncategorized',
              propertyId: currentPropertyId,
              imageUrl: newItem.imageUrl,
              isPrivate: newItem.isPrivate!
          };

          if (editingId) {
            onUpdateItem(itemData as InventoryItem);
          } else {
            onAddItem(itemData as InventoryItem);
          }

          setIsModalOpen(false);
      }
  };

  const handleDelete = () => {
    if (editingId && window.confirm('Are you sure you want to delete this item?')) {
        onDeleteItem(editingId);
        setIsModalOpen(false);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
        setNewItem(prev => ({ ...prev, imageUrl: reader.result as string }));
        setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const getCategoryIcon = (catId: string) => {
      const cat = CATEGORIES.find(c => c.id === catId);
      return cat ? cat.icon : '📦';
  };

  return (
    <div className="p-4 pb-24 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800">Inventory</h2>
        <div className="flex bg-slate-100 p-1 rounded-lg">
             <button 
                onClick={() => { setViewScope('public'); setSelectedLocation(null); }}
                className={`p-2 rounded-md ${viewScope === 'public' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400'}`}
             >
                 <Users size={18} />
             </button>
             <button 
                onClick={() => { setViewScope('private'); setSelectedLocation(null); }}
                className={`p-2 rounded-md ${viewScope === 'private' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400'}`}
             >
                 <Lock size={18} />
             </button>
        </div>
      </div>

      <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-600 mb-2">
              {viewScope === 'public' ? 'Public Items' : 'My Room Items'}
          </h3>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
            type="text" 
            placeholder="Search items..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white pl-10 pr-4 py-3 rounded-2xl border-none shadow-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <button 
            onClick={handleOpenAdd}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white w-8 h-8 rounded-lg flex items-center justify-center"
        >
            <Plus size={18} />
        </button>
      </div>

      {/* Category Shortcuts */}
      <div className="flex overflow-x-auto space-x-2 mb-2 pb-1 no-scrollbar">
        <button
            onClick={() => setSelectedCategory(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                selectedCategory === null 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-white text-slate-600 border border-slate-100 hover:bg-slate-50'
            }`}
        >
            All Categories
        </button>
        {CATEGORIES.map(cat => (
            <button
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    selectedCategory === cat.id 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'bg-white text-slate-600 border border-slate-100 hover:bg-slate-50'
                }`}
            >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
            </button>
        ))}
      </div>

      {/* Location Shortcuts */}
      <div className="flex overflow-x-auto space-x-2 mb-4 pb-1 no-scrollbar">
        <button
            onClick={() => setSelectedLocation(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                selectedLocation === null 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-white text-slate-600 border border-slate-100 hover:bg-slate-50'
            }`}
        >
            <MapPin size={12} />
            All Locations
        </button>
        {displayLocations.map(loc => (
            <button
                key={loc}
                onClick={() => setSelectedLocation(selectedLocation === loc ? null : loc)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    selectedLocation === loc 
                    ? 'bg-emerald-600 text-white shadow-md' 
                    : 'bg-white text-slate-600 border border-slate-100 hover:bg-slate-50'
                }`}
            >
                <MapPin size={12} />
                <span>{loc}</span>
            </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-4 overflow-y-auto pb-20">
        {filteredItems.map(item => (
            <div 
                key={item.id} 
                onClick={() => handleOpenEdit(item)}
                className="bg-white p-3 rounded-2xl shadow-sm border border-slate-50 flex flex-col active:scale-[0.98] transition-transform cursor-pointer"
            >
                <div className="h-24 bg-slate-100 rounded-xl mb-3 flex items-center justify-center overflow-hidden relative">
                    {item.imageUrl ? (
                         <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                        <PackageOpen className="text-slate-300" size={32} />
                    )}
                    <span className="absolute top-2 right-2 bg-white/80 backdrop-blur text-[10px] font-bold px-2 py-0.5 rounded-full text-slate-600">
                        x{item.quantity}
                    </span>
                     <span className="absolute bottom-2 right-2 bg-white/80 backdrop-blur text-[10px] px-1.5 py-0.5 rounded-full" title={item.category}>
                        {getCategoryIcon(item.category)}
                    </span>
                    {item.isPrivate && (
                        <span className="absolute bottom-2 left-2 bg-slate-900/10 backdrop-blur p-1 rounded-full text-slate-600">
                            <Lock size={10} />
                        </span>
                    )}
                </div>
                <h4 className="font-bold text-slate-800 text-sm mb-1">{item.name}</h4>
                <div className="flex justify-between items-end mt-auto">
                    <p className="text-[10px] text-slate-500 bg-slate-50 px-2 py-1 rounded-md truncate max-w-[80px]">{item.location}</p>
                    <span className="text-[10px] text-slate-400">{item.category}</span>
                </div>
            </div>
        ))}
        {filteredItems.length === 0 && <div className="col-span-2 text-center text-slate-400 py-10">No items found</div>}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Item" : "Add Item"}>
        <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
            {/* Image Upload Area */}
            <div className="flex justify-center">
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-colors overflow-hidden relative"
                >
                    {newItem.imageUrl ? (
                        <img src={newItem.imageUrl} className="w-full h-full object-cover" />
                    ) : (
                        <>
                            {isUploading ? <Loader2 className="animate-spin text-slate-400" /> : <Camera className="text-slate-300 mb-2" size={32} />}
                            <span className="text-xs text-slate-400">Take photo or upload</span>
                        </>
                    )}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleImageUpload}
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Item Name</label>
                <input 
                    type="text" 
                    value={newItem.name} 
                    onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                    className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                    placeholder="e.g. AA Batteries"
                />
            </div>
            
            {/* Category Selector */}
            <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                <div className="grid grid-cols-3 gap-2">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setNewItem({...newItem, category: cat.id})}
                            className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] transition-all ${
                                newItem.category === cat.id 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold' 
                                : 'bg-slate-50 border-transparent text-slate-500 hover:bg-slate-100'
                            }`}
                        >
                            <span className="text-lg mb-1">{cat.icon}</span>
                            <span>{cat.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Quantity Stepper */}
            <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Quantity</label>
                <div className="flex items-center space-x-4 bg-slate-50 p-2 rounded-xl w-fit">
                    <button 
                        onClick={() => setNewItem({...newItem, quantity: Math.max(1, (newItem.quantity || 1) - 1)})}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-slate-600 active:scale-95 transition-transform"
                    >
                        <Minus size={16} />
                    </button>
                    <span className="font-bold text-lg w-8 text-center text-slate-800">{newItem.quantity}</span>
                    <button 
                         onClick={() => setNewItem({...newItem, quantity: (newItem.quantity || 1) + 1})}
                         className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-indigo-600 active:scale-95 transition-transform"
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

             <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Location ({viewScope === 'private' ? 'Private' : 'Public'})</label>
                <input 
                    type="text" 
                    value={newItem.location} 
                    onChange={(e) => setNewItem({...newItem, location: e.target.value})}
                    className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 mb-2"
                    placeholder="Type or select below"
                />
                <div className="flex flex-wrap gap-2">
                    {commonLocations.map(loc => (
                        <button 
                            key={loc}
                            onClick={() => setNewItem({...newItem, location: loc})}
                            className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[10px] hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        >
                            {loc}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="flex gap-3 pt-2">
                {editingId && (
                    <button 
                        onClick={handleDelete}
                        className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center space-x-2"
                    >
                        <Trash2 size={18} />
                        <span>Delete</span>
                    </button>
                )}
                <button 
                    onClick={handleSave}
                    className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-200 flex items-center justify-center space-x-2"
                >
                    <Save size={18} />
                    <span>Confirm</span>
                </button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default InventoryFeature;