import React, { useState, useRef } from 'react';
import { InventoryItem, Property } from '../types';
import { Search, Plus, Filter, PackageOpen, Camera, Loader2, Image as ImageIcon, Trash2, Save, Lock, Users, Minus, MapPin } from 'lucide-react';
import Modal from '../components/Modal';
import { readImage } from '../services/image';
import { Text, t, tName } from '../services/i18n';

interface InventoryFeatureProps {
  items: InventoryItem[];
  currentPropertyId: string;
  onAddItem: (item: InventoryItem) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
}

const CATEGORIES: { id: string; label: Text; icon: string }[] = [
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

  const commonLocations: Text[] = viewScope === 'public' 
    ? ['Living Room', 'Kitchen', 'Bathroom', 'Garage', 'Storage']
    : ['My Bedroom', 'Desk', 'Wardrobe', 'Nightstand'];

  // Calculate all unique locations currently in use for the active scope + common defaults
  const availableItems = items.filter(i => i.propertyId === currentPropertyId && (viewScope === 'private' ? i.isPrivate : !i.isPrivate));
  const usedLocations = Array.from(new Set(availableItems.map(i => i.location))).filter(Boolean);
  const displayLocations = Array.from(new Set<string>([...commonLocations, ...usedLocations])).sort((a, b) => tName(a).localeCompare(tName(b)));
  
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
              location: newItem.location || t('Uncategorized'),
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
    if (editingId && window.confirm(t('Are you sure you want to delete this item?'))) {
        onDeleteItem(editingId);
        setIsModalOpen(false);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    event.target.value = ''; // Allow picking the same file again
    readImage(file)
        .then(
            image => setNewItem(prev => ({ ...prev, imageUrl: image })),
            () => alert(t('This image format is not supported by your browser.'))
        )
        .finally(() => setIsUploading(false));
  };

  const getCategoryIcon = (catId: string) => {
      const cat = CATEGORIES.find(c => c.id === catId);
      return cat ? cat.icon : '📦';
  };

  return (
    <div className="p-4 pb-24 lg:p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800">{t('Inventory')}</h2>
        <div className="flex glass-inset p-1 rounded-lg">
             <button 
                onClick={() => { setViewScope('public'); setSelectedLocation(null); }}
                aria-label={t('Public items')}
                className={`p-2 rounded-md ${viewScope === 'public' ? 'glass-raised text-indigo-600' : 'text-slate-600'}`}
             >
                 <Users size={18} />
             </button>
             <button 
                onClick={() => { setViewScope('private'); setSelectedLocation(null); }}
                aria-label={t('My room items')}
                className={`p-2 rounded-md ${viewScope === 'private' ? 'glass-raised text-indigo-600' : 'text-slate-600'}`}
             >
                 <Lock size={18} />
             </button>
        </div>
      </div>

      <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-700 mb-2">
              {viewScope === 'public' ? t('Public Items') : t('My Room Items')}
          </h3>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
        <input 
            type="text" 
            placeholder={t('Search items...')} 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full glass-field pl-10 pr-12 py-3 rounded-2xl text-slate-800"
        />
        <button 
            onClick={handleOpenAdd}
            aria-label={t('Add item')}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white w-8 h-8 rounded-lg flex items-center justify-center"
        >
            <Plus size={18} />
        </button>
      </div>

      {/* Category Shortcuts */}
      <div className="flex overflow-x-auto lg:flex-wrap gap-2 mb-2 pb-1 no-scrollbar">
        <button
            onClick={() => setSelectedCategory(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                selectedCategory === null 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'bg-white/60 text-slate-700 border border-white/70 hover:bg-white/90'
            }`}
        >
            {t('All Categories')}
        </button>
        {CATEGORIES.map(cat => (
            <button
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    selectedCategory === cat.id 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'bg-white/60 text-slate-700 border border-white/70 hover:bg-white/90'
                }`}
            >
                <span>{cat.icon}</span>
                <span>{t(cat.label)}</span>
            </button>
        ))}
      </div>

      {/* Location Shortcuts */}
      <div className="flex overflow-x-auto lg:flex-wrap gap-2 mb-4 pb-1 no-scrollbar">
        <button
            onClick={() => setSelectedLocation(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                selectedLocation === null 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'bg-white/60 text-slate-700 border border-white/70 hover:bg-white/90'
            }`}
        >
            <MapPin size={12} />
            {t('All Locations')}
        </button>
        {displayLocations.map(loc => (
            <button
                key={loc}
                onClick={() => setSelectedLocation(selectedLocation === loc ? null : loc)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    selectedLocation === loc 
                    ? 'bg-emerald-600 text-white shadow-md' 
                    : 'bg-white/60 text-slate-700 border border-white/70 hover:bg-white/90'
                }`}
            >
                <MapPin size={12} />
                <span>{tName(loc)}</span>
            </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredItems.map(item => (
            <div 
                key={item.id} 
                onClick={() => handleOpenEdit(item)}
                className="glass p-3 rounded-2xl flex flex-col active:scale-[0.98] transition-transform cursor-pointer"
            >
                <div className="h-24 lg:h-32 glass-inset rounded-xl mb-3 flex items-center justify-center overflow-hidden relative">
                    {item.imageUrl ? (
                         <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                        <PackageOpen className="text-slate-500" size={32} />
                    )}
                    <span className="absolute top-2 right-2 bg-white/90 text-[10px] font-bold px-2 py-0.5 rounded-full text-slate-700">
                        x{item.quantity}
                    </span>
                     <span className="absolute bottom-2 right-2 bg-white/90 text-[10px] px-1.5 py-0.5 rounded-full" title={tName(item.category)}>
                        {getCategoryIcon(item.category)}
                    </span>
                    {item.isPrivate && (
                        <span className="absolute bottom-2 left-2 bg-white/90 p-1 rounded-full text-slate-700">
                            <Lock size={10} />
                        </span>
                    )}
                </div>
                <h4 className="font-bold text-slate-800 text-sm mb-1">{item.name}</h4>
                <div className="flex justify-between items-end mt-auto">
                    <p className="text-[10px] text-slate-600 glass-inset px-2 py-1 rounded-md truncate max-w-[80px]">{tName(item.location)}</p>
                    <span className="text-[10px] text-slate-600">{tName(item.category)}</span>
                </div>
            </div>
        ))}
        {filteredItems.length === 0 && <div className="col-span-full text-center text-slate-600 py-10 glass rounded-2xl">{t('No items found')}</div>}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('Edit Item') : t('Add Item')}>
        <div className="space-y-4">
            {/* Image Upload Area */}
            <div className="flex justify-center">
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 glass-inset border-2 border-dashed border-slate-400/40 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-white/70 transition-colors overflow-hidden relative"
                >
                    {newItem.imageUrl ? (
                        <img src={newItem.imageUrl} className="w-full h-full object-cover" />
                    ) : (
                        <>
                            {isUploading ? <Loader2 className="animate-spin text-slate-600" /> : <Camera className="text-slate-500 mb-2" size={32} />}
                            <span className="text-xs text-slate-600">{t('Take photo or upload')}</span>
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
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('Item Name')}</label>
                <input 
                    type="text" 
                    value={newItem.name} 
                    onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                    className="w-full glass-field p-3 rounded-xl"
                    placeholder={t('e.g. AA Batteries')}
                />
            </div>
            
            {/* Category Selector */}
            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('Category')}</label>
                <div className="grid grid-cols-3 gap-2">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setNewItem({...newItem, category: cat.id})}
                            className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] transition-all ${
                                newItem.category === cat.id 
                                ? 'bg-indigo-500/10 border-indigo-200 text-indigo-700 font-bold' 
                                : 'bg-white/50 border-white/70 text-slate-600 hover:bg-white/80'
                            }`}
                        >
                            <span className="text-lg mb-1">{cat.icon}</span>
                            <span>{t(cat.label)}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Quantity Stepper */}
            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('Quantity')}</label>
                <div className="flex items-center space-x-4 glass-inset p-2 rounded-xl w-fit">
                    <button 
                        onClick={() => setNewItem({...newItem, quantity: Math.max(1, (newItem.quantity || 1) - 1)})}
                        className="w-8 h-8 flex items-center justify-center glass-raised rounded-lg text-slate-700 active:scale-95 transition-transform"
                    >
                        <Minus size={16} />
                    </button>
                    <span className="font-bold text-lg w-8 text-center text-slate-800">{newItem.quantity}</span>
                    <button 
                         onClick={() => setNewItem({...newItem, quantity: (newItem.quantity || 1) + 1})}
                         className="w-8 h-8 flex items-center justify-center glass-raised rounded-lg text-indigo-600 active:scale-95 transition-transform"
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

             <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{viewScope === 'private' ? t('Location (private)') : t('Location (public)')}</label>
                <input 
                    type="text" 
                    value={newItem.location} 
                    onChange={(e) => setNewItem({...newItem, location: e.target.value})}
                    className="w-full glass-field p-3 rounded-xl mb-2"
                    placeholder={t('Type or select below')}
                />
                <div className="flex flex-wrap gap-2">
                    {commonLocations.map(loc => (
                        <button 
                            key={loc}
                            onClick={() => setNewItem({...newItem, location: t(loc)})}
                            className="px-3 py-1 glass-inset text-slate-600 rounded-lg text-[10px] hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        >
                            {t(loc)}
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
                        <span>{t('Delete')}</span>
                    </button>
                )}
                <button 
                    onClick={handleSave}
                    className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20 flex items-center justify-center space-x-2"
                >
                    <Save size={18} />
                    <span>{t('Confirm')}</span>
                </button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default InventoryFeature;