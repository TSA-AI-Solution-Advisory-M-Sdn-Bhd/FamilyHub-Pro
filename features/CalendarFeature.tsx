
import React, { useState } from 'react';
import { Reminder, Contact } from '../types';
import { ChevronLeft, ChevronRight, Clock, MapPin, CheckCircle2, Circle, Plus, BellRing, Repeat, Calendar as CalendarIcon, Users } from 'lucide-react';
import Modal from '../components/Modal';

interface CalendarFeatureProps {
  reminders: Reminder[];
  onToggleReminder: (id: string) => void;
  onAddReminder: (reminder: Reminder) => void;
  contacts: Contact[];
  currentPropertyId: string;
}

const CalendarFeature: React.FC<CalendarFeatureProps> = ({ 
    reminders, 
    onToggleReminder, 
    onAddReminder,
    contacts,
    currentPropertyId
}) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDate = new Date();
  const [currentMonth, setCurrentMonth] = useState(todayDate.getMonth()); // 0-11
  const [currentYear, setCurrentYear] = useState(todayDate.getFullYear());
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newReminder, setNewReminder] = useState<Partial<Reminder>>({
    title: '',
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    type: 'Other',
    person: '',
    repeat: 'none'
  });

  const propertyReminders = reminders.filter(r => r.propertyId === currentPropertyId);

  const handlePrevMonth = () => {
      if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(currentYear - 1); }
      else { setCurrentMonth(currentMonth - 1); }
  };

  const handleNextMonth = () => {
      if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(currentYear + 1); }
      else { setCurrentMonth(currentMonth + 1); }
  };

  const handleDayClick = (day: number) => {
      const monthStr = (currentMonth + 1).toString().padStart(2, '0');
      const dayStr = day.toString().padStart(2, '0');
      setNewReminder({ ...newReminder, date: `${currentYear}-${monthStr}-${dayStr}` });
      setIsModalOpen(true);
  };

  const handleSave = () => {
    if (newReminder.title && newReminder.person) {
      onAddReminder({
        id: Date.now().toString(),
        title: newReminder.title,
        date: newReminder.date!,
        time: newReminder.time!,
        type: newReminder.type!,
        person: newReminder.person,
        completed: false,
        propertyId: currentPropertyId,
        repeat: newReminder.repeat as any
      });
      setIsModalOpen(false);
      
      // Mock System Notification
      alert(`System Notification: Shared reminder sent to ${newReminder.person}`);

      setNewReminder({ 
          title: '', 
          date: new Date().toISOString().split('T')[0], 
          time: '09:00', 
          type: 'Other', 
          person: '',
          repeat: 'none'
      });
    } else {
        alert("Please fill in title and assign a person.");
    }
  };

  const renderCalendarDays = () => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    
    const slots = [];
    
    // Empty slots for previous month
    for (let i = 0; i < firstDayIndex; i++) {
        slots.push(<div key={`empty-${i}`} className="h-10 w-10"></div>);
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const monthStr = (currentMonth + 1).toString().padStart(2, '0');
        const dayStr = i.toString().padStart(2, '0');
        const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
        
        const hasEvent = propertyReminders.some(r => r.date === dateStr);
        const isToday = i === todayDate.getDate() && currentMonth === todayDate.getMonth() && currentYear === todayDate.getFullYear();
        
        slots.push(
            <button 
                key={i} 
                onClick={() => handleDayClick(i)}
                className={`h-10 w-10 flex flex-col items-center justify-center rounded-full text-sm font-medium relative transition-colors 
                    ${isToday ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-700 hover:bg-slate-100'}`}
            >
                {i}
                {hasEvent && !isToday && <span className="absolute bottom-1.5 w-1 h-1 bg-amber-400 rounded-full"></span>}
                {hasEvent && isToday && <span className="absolute bottom-1.5 w-1 h-1 bg-white rounded-full"></span>}
            </button>
        );
    }
    return slots;
  };

  const monthNames = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

  // Filter list for selected month
  const currentMonthReminders = propertyReminders.filter(r => {
      const rDate = new Date(r.date);
      return rDate.getMonth() === currentMonth && rDate.getFullYear() === currentYear;
  }).sort((a,b) => a.date.localeCompare(b.date));

  return (
    <div className="p-4 pb-24 space-y-6 relative min-h-screen bg-slate-50">
      <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">Family Calendar</h2>
      </div>

      {/* Calendar Widget */}
      <div className="bg-white rounded-3xl shadow-sm p-5 border border-slate-100">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-800">{monthNames[currentMonth]} {currentYear}</h2>
            <div className="flex space-x-2">
                <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded-full"><ChevronLeft size={20} className="text-slate-400"/></button>
                <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded-full"><ChevronRight size={20} className="text-slate-400"/></button>
            </div>
        </div>
        
        <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs text-slate-400 font-medium">
            {days.map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 justify-items-center">
            {renderCalendarDays()}
        </div>
      </div>

      {/* Reminder List */}
      <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800">Schedule ({monthNames[currentMonth]})</h3>
        </div>
        
        <div className="space-y-3">
            {currentMonthReminders.length === 0 ? (
                 <div className="text-center py-10 text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
                    <CalendarIcon size={32} className="mx-auto mb-2 opacity-50"/>
                    <p className="text-sm">No events this month</p>
                    <button onClick={() => setIsModalOpen(true)} className="mt-2 text-indigo-600 text-xs font-bold">Add One</button>
                </div>
            ) : (
                currentMonthReminders.map(reminder => (
                    <div key={reminder.id} className={`group flex items-start bg-white p-4 rounded-2xl shadow-sm border border-slate-100 transition-all ${reminder.completed ? 'opacity-50' : ''}`}>
                        <button onClick={() => onToggleReminder(reminder.id)} className="mt-1 mr-4 text-slate-300 hover:text-indigo-500 transition-colors">
                            {reminder.completed ? <CheckCircle2 className="text-emerald-500" /> : <Circle />}
                        </button>
                        <div className="flex-1">
                            <div className="flex justify-between">
                                <h4 className={`font-semibold ${reminder.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                    {reminder.title}
                                </h4>
                                <div className="text-right">
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full block mb-1 w-fit ml-auto ${
                                        reminder.type === 'medical' ? 'bg-red-50 text-red-500' : 
                                        reminder.type === 'tutoring' ? 'bg-blue-50 text-blue-500' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {reminder.type === 'medical' ? 'Medical' : reminder.type === 'tutoring' ? 'Tutoring' : reminder.type}
                                    </span>
                                    <span className="text-[10px] text-slate-400">{reminder.date.slice(5)}</span>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4 mt-1 text-xs text-slate-500">
                                <div className="flex items-center space-x-1">
                                    <Clock size={14} />
                                    <span>{reminder.time}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                    {/* Visual indicator that this is a shared event assigned to someone */}
                                    <div className={`flex items-center space-x-1 px-1.5 py-0.5 rounded-md ${reminder.person === 'Everyone' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100'}`}>
                                        <Users size={12} />
                                        <span>{reminder.person}</span>
                                    </div>
                                </div>
                                {reminder.repeat && reminder.repeat !== 'none' && (
                                    <div className="flex items-center space-x-1 text-indigo-500">
                                        <Repeat size={14} />
                                        <span className="capitalize">{reminder.repeat}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
      </div>

      {/* Floating Add Button */}
      <button 
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-indigo-300 hover:scale-105 active:scale-95 transition-transform z-40"
      >
        <Plus size={28} />
      </button>

      {/* Add Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Event">
        <div className="space-y-4">
            <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                <input 
                    type="text" 
                    value={newReminder.title} 
                    onChange={(e) => setNewReminder({...newReminder, title: e.target.value})}
                    className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                    placeholder="e.g. Piano Lesson"
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
                    <input 
                        type="date" 
                        value={newReminder.date}
                        onChange={(e) => setNewReminder({...newReminder, date: e.target.value})}
                        className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Time</label>
                    <input 
                        type="time" 
                        value={newReminder.time}
                        onChange={(e) => setNewReminder({...newReminder, time: e.target.value})}
                        className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                </div>
            </div>
            
            {/* Repeat Option */}
             <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Repeat</label>
                <div className="flex space-x-2">
                    {['none', 'daily', 'weekly', 'monthly'].map(r => (
                        <button 
                            key={r}
                            onClick={() => setNewReminder({...newReminder, repeat: r as any})}
                            className={`flex-1 py-2 rounded-lg text-xs border transition-colors ${
                                newReminder.repeat === r 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold' 
                                : 'bg-slate-50 border-slate-100 text-slate-500'
                            }`}
                        >
                            {r === 'none' ? 'None' : r.charAt(0).toUpperCase() + r.slice(1)}
                        </button>
                    ))}
                </div>
            </div>
            
            {/* Type Selector */}
            <div>
                 <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                 <div className="flex flex-wrap gap-2 mb-2">
                    {['Medical', 'Tutoring', 'Lifestyle', 'Work', 'Other'].map(tag => (
                        <button 
                            key={tag}
                            onClick={() => setNewReminder({...newReminder, type: tag})}
                            className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
                                newReminder.type === tag 
                                ? 'bg-indigo-600 text-white' 
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                        >
                            {tag}
                        </button>
                    ))}
                 </div>
            </div>

            {/* Member Selector */}
             <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Assign To (Shared Calendar)</label>
                <div className="relative">
                    <select 
                        value={newReminder.person} 
                        onChange={(e) => setNewReminder({...newReminder, person: e.target.value})}
                        className="w-full bg-slate-50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 appearance-none"
                    >
                        <option value="">Select Member...</option>
                        {contacts.map(contact => (
                            <option key={contact.id} value={contact.name}>{contact.name} ({contact.role || 'Member'})</option>
                        ))}
                         <option value="Everyone">Everyone</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <BellRing size={16} />
                    </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 pl-1">
                    Selected member (and all subscribed family) will see this event.
                </p>
            </div>

            <button 
                onClick={handleSave}
                className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold mt-2 shadow-lg shadow-indigo-200"
            >
                Save Event
            </button>
        </div>
      </Modal>
    </div>
  );
};

export default CalendarFeature;
