import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  BookOpen, 
  Plus, 
  Edit2, 
  Trash2,
  Search,
  Tag,
  Save,
  X,
  Download,
  Upload
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const CategoryBadge = ({ category }) => {
  const colors = {
    general: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
    hours: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    location: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    services: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    pricing: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    booking: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colors[category] || colors.general}`}>
      {category.charAt(0).toUpperCase() + category.slice(1)}
    </span>
  );
};

const KnowledgeBaseItem = ({ item, onEdit, onDelete }) => {
  return (
    <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <CategoryBadge category={item.category} />
            <span className="text-xs text-zinc-600">
              Updated {format(new Date(item.updated_at), 'MMM d, yyyy')}
            </span>
          </div>
          <h3 className="text-sm font-medium text-zinc-100 mb-2">{item.question}</h3>
          <p className="text-sm text-zinc-400 whitespace-pre-wrap">{item.answer}</p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(item)}
            className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
            data-testid={`edit-kb-${item.id}`}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(item.id)}
            className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
            data-testid={`delete-kb-${item.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const KnowledgeBaseDialog = ({ open, onOpenChange, item, onSubmit }) => {
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    category: 'general'
  });

  useEffect(() => {
    if (item) {
      setFormData({
        question: item.question,
        answer: item.answer,
        category: item.category
      });
    } else {
      setFormData({
        question: '',
        answer: '',
        category: 'general'
      });
    }
  }, [item, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData, item?.id);
    onOpenChange(false);
  };

  const categories = ['general', 'hours', 'location', 'services', 'pricing', 'booking'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#18181B] border-zinc-800 text-zinc-100 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-medium text-zinc-100 font-['Outfit']">
            {item ? 'Edit FAQ Entry' : 'Add FAQ Entry'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Question</Label>
            <Input
              value={formData.question}
              onChange={(e) => setFormData({ ...formData, question: e.target.value })}
              placeholder="What question does this answer?"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              required
              data-testid="kb-question-input"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Answer</Label>
            <Textarea
              value={formData.answer}
              onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
              placeholder="Provide a helpful answer..."
              className="bg-zinc-900 border-zinc-800 text-zinc-100 resize-none"
              rows={4}
              required
              data-testid="kb-answer-input"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Category</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger className="bg-zinc-900 border-zinc-800 text-zinc-100" data-testid="kb-category-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 border-zinc-700 text-zinc-400 hover:text-zinc-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-violet-600 hover:bg-violet-500"
              data-testid="save-kb-button"
            >
              <Save className="w-4 h-4 mr-2" />
              {item ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const KnowledgeBase = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    fetchKnowledgeBase();
  }, []);

  const fetchKnowledgeBase = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/knowledge-base`, { withCredentials: true });
      setItems(data);
    } catch (error) {
      console.error('Error fetching knowledge base:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formData, itemId) => {
    try {
      if (itemId) {
        await axios.put(
          `${API_URL}/api/knowledge-base/${itemId}`,
          formData,
          { withCredentials: true }
        );
        toast.success('FAQ entry updated');
      } else {
        await axios.post(
          `${API_URL}/api/knowledge-base`,
          formData,
          { withCredentials: true }
        );
        toast.success('FAQ entry created');
      }
      fetchKnowledgeBase();
    } catch (error) {
      console.error('Error saving knowledge base item:', error);
      toast.error('Failed to save FAQ entry');
    }
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this FAQ entry?')) return;
    
    try {
      await axios.delete(`${API_URL}/api/knowledge-base/${itemId}`, { withCredentials: true });
      fetchKnowledgeBase();
      toast.success('FAQ entry deleted');
    } catch (error) {
      console.error('Error deleting knowledge base item:', error);
      toast.error('Failed to delete FAQ entry');
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(items, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'knowledge-base-export.json';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Knowledge base exported');
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const importedItems = JSON.parse(text);
      
      if (!Array.isArray(importedItems)) {
        toast.error('Invalid file format');
        return;
      }
      
      let imported = 0;
      for (const item of importedItems) {
        if (item.question && item.answer) {
          await axios.post(
            `${API_URL}/api/knowledge-base`,
            {
              question: item.question,
              answer: item.answer,
              category: item.category || 'general'
            },
            { withCredentials: true }
          );
          imported++;
        }
      }
      
      fetchKnowledgeBase();
      toast.success(`Imported ${imported} FAQ entries`);
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Failed to import file');
    }
    
    e.target.value = '';
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const categories = ['all', 'general', 'hours', 'location', 'services', 'pricing', 'booking'];

  const filteredItems = items.filter((item) => {
    const matchesSearch = 
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-pulse-soft text-zinc-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-50 font-['Outfit']">Knowledge Base</h1>
          <p className="text-sm text-zinc-500 mt-1">FAQ entries the AI uses to answer customer questions</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
            id="import-file"
          />
          <Button
            variant="outline"
            onClick={() => document.getElementById('import-file').click()}
            className="border-zinc-700 text-zinc-400 hover:text-zinc-100"
            data-testid="import-kb-button"
          >
            <Upload className="w-4 h-4 mr-2" />
            Import
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            className="border-zinc-700 text-zinc-400 hover:text-zinc-100"
            data-testid="export-kb-button"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button
            onClick={handleAdd}
            className="bg-violet-600 hover:bg-violet-500"
            data-testid="add-kb-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Entry
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or answers..."
            className="pl-10 bg-zinc-900 border-zinc-800 text-zinc-100"
            data-testid="kb-search-input"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={categoryFilter === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCategoryFilter(cat)}
              className={categoryFilter === cat 
                ? 'bg-violet-600 hover:bg-violet-500' 
                : 'border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }
              data-testid={`filter-category-${cat}`}
            >
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-12 text-center">
          <BookOpen className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-zinc-300 mb-1">No entries found</h3>
          <p className="text-sm text-zinc-500">
            {items.length === 0 
              ? 'Start by adding FAQ entries for your business'
              : 'No entries match your search criteria'
            }
          </p>
          {items.length === 0 && (
            <Button
              onClick={handleAdd}
              className="mt-4 bg-violet-600 hover:bg-violet-500"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Entry
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <KnowledgeBaseItem
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <KnowledgeBaseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editingItem}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default KnowledgeBase;
