import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  MessageSquare, 
  Search, 
  Send, 
  AlertCircle, 
  CheckCircle,
  Phone,
  User,
  Clock,
  Zap,
  Bot,
  Loader2
} from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ChannelBadge = ({ channel }) => {
  const isWhatsApp = channel === 'whatsapp';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${isWhatsApp ? 'badge-whatsapp' : 'badge-instagram'}`}>
      {isWhatsApp ? (
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      ) : (
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      )}
      {isWhatsApp ? 'WhatsApp' : 'Instagram'}
    </span>
  );
};

const ConversationItem = ({ conversation, isActive, onClick }) => {
  const timeAgo = conversation.last_message_at 
    ? format(new Date(conversation.last_message_at), 'MMM d, h:mm a')
    : '';

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 border-b border-zinc-800/50 transition-colors ${
        isActive ? 'conversation-active' : 'hover:bg-zinc-900/30'
      }`}
      data-testid={`conversation-item-${conversation.id}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-zinc-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-100 truncate">
              {conversation.customer_name}
            </span>
            <span className="text-xs text-zinc-500 flex-shrink-0">{timeAgo}</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <ChannelBadge channel={conversation.channel} />
            {conversation.needs_handoff && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium badge-warning">
                <AlertCircle className="w-3 h-3" />
                Handoff
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-500 mt-1 truncate">
            {conversation.last_message || 'No messages yet'}
          </p>
        </div>
      </div>
    </button>
  );
};

const MessageBubble = ({ message }) => {
  const isUser = message.sender === 'user';
  const isAI = message.sender === 'ai';
  const isAdmin = message.sender === 'admin';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3 animate-fadeIn`}>
      <div className={`max-w-[80%] px-4 py-3 ${
        isUser ? 'message-user' : isAdmin ? 'message-admin' : 'message-ai'
      }`}>
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs font-medium ${
            isUser ? 'text-zinc-400' : isAdmin ? 'text-emerald-400' : 'text-violet-400'
          }`}>
            {isUser ? 'Customer' : isAdmin ? 'You' : 'AI Assistant'}
          </span>
          <span className="text-xs text-zinc-600">
            {format(new Date(message.created_at), 'h:mm a')}
          </span>
        </div>
        <p className="text-sm text-zinc-200 whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
};

const ChatWindow = ({ conversation, messages, onSendMessage, onToggleHandoff }) => {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (newMessage.trim()) {
      onSendMessage(newMessage);
      setNewMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#09090B]">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm">Select a conversation to view</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#09090B]">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
            <User className="w-5 h-5 text-zinc-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-zinc-100">{conversation.customer_name}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <Phone className="w-3 h-3 text-zinc-500" />
              <span className="text-xs text-zinc-500">{conversation.customer_phone}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ChannelBadge channel={conversation.channel} />
          <Button
            variant={conversation.needs_handoff ? "default" : "outline"}
            size="sm"
            onClick={() => onToggleHandoff(!conversation.needs_handoff)}
            className={conversation.needs_handoff 
              ? "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20" 
              : "border-zinc-700 text-zinc-400 hover:text-zinc-100"
            }
            data-testid="toggle-handoff-button"
          >
            {conversation.needs_handoff ? (
              <>
                <AlertCircle className="w-4 h-4 mr-1" />
                Handoff Active
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-1" />
                Mark as Handoff
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-zinc-800">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-600"
            data-testid="message-input"
          />
          <Button 
            onClick={handleSend}
            className="bg-violet-600 hover:bg-violet-500"
            data-testid="send-message-button"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const Conversations = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSimulator, setShowSimulator] = useState(false);
  const [filterHandoff, setFilterHandoff] = useState('all');
  const [simulatorData, setSimulatorData] = useState({
    phone: '+1555000' + Math.floor(Math.random() * 1000),
    name: 'Test Customer',
    message: '',
    channel: 'whatsapp'
  });
  const [simulatorLoading, setSimulatorLoading] = useState(false);
  const [simulatorResponse, setSimulatorResponse] = useState(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/conversations`, { withCredentials: true });
      setConversations(data);
      if (data.length > 0 && !selectedConv) {
        selectConversation(data[0]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (conv) => {
    setSelectedConv(conv);
    try {
      const { data } = await axios.get(`${API_URL}/api/conversations/${conv.id}`, { withCredentials: true });
      setMessages(data.messages);
      // Update local conversation state
      setSelectedConv(data.conversation);
    } catch (error) {
      console.error('Error fetching conversation:', error);
    }
  };

  const sendMessage = async (content) => {
    try {
      await axios.post(
        `${API_URL}/api/conversations/${selectedConv.id}/messages`,
        { conversation_id: selectedConv.id, content, sender: 'admin' },
        { withCredentials: true }
      );
      // Refresh messages
      const { data } = await axios.get(`${API_URL}/api/conversations/${selectedConv.id}`, { withCredentials: true });
      setMessages(data.messages);
      setSelectedConv(data.conversation);
      // Refresh conversation list
      fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const toggleHandoff = async (needsHandoff) => {
    try {
      await axios.put(
        `${API_URL}/api/conversations/${selectedConv.id}/handoff`,
        null,
        { 
          params: { needs_handoff: needsHandoff },
          withCredentials: true 
        }
      );
      setSelectedConv(prev => ({ ...prev, needs_handoff: needsHandoff }));
      fetchConversations();
      toast.success(needsHandoff ? 'Marked for handoff' : 'Handoff resolved');
    } catch (error) {
      console.error('Error toggling handoff:', error);
      toast.error('Failed to update handoff status');
    }
  };

  const simulateWebhook = async () => {
    if (!simulatorData.message.trim()) {
      toast.error('Please enter a message');
      return;
    }
    
    setSimulatorLoading(true);
    setSimulatorResponse(null);
    
    try {
      const endpoint = simulatorData.channel === 'whatsapp' 
        ? '/api/webhook/whatsapp' 
        : '/api/webhook/instagram';
      
      const { data } = await axios.post(
        `${API_URL}${endpoint}`,
        simulatorData,
        { withCredentials: true }
      );
      
      setSimulatorResponse(data);
      toast.success('Message processed successfully');
      
      // Refresh conversations
      fetchConversations();
      
    } catch (error) {
      console.error('Webhook simulation error:', error);
      toast.error('Failed to simulate webhook');
    } finally {
      setSimulatorLoading(false);
    }
  };

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = conv.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.customer_phone.includes(searchQuery);
    
    if (filterHandoff === 'handoff') {
      return matchesSearch && conv.needs_handoff;
    } else if (filterHandoff === 'active') {
      return matchesSearch && !conv.needs_handoff && conv.status === 'active';
    }
    return matchesSearch;
  });

  const handoffCount = conversations.filter(c => c.needs_handoff).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-pulse-soft text-zinc-500">Loading conversations...</div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-50 font-['Outfit']">Conversations</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage customer conversations across channels</p>
        </div>
        <Button
          onClick={() => setShowSimulator(true)}
          className="bg-violet-600 hover:bg-violet-500"
          data-testid="simulate-webhook-button"
        >
          <Zap className="w-4 h-4 mr-2" />
          Test AI Response
        </Button>
      </div>

      <div className="flex h-[calc(100%-5rem)] border border-zinc-800 rounded-xl overflow-hidden">
        {/* Conversation List */}
        <div className="w-80 border-r border-zinc-800 flex flex-col bg-[#18181B]">
          <div className="p-3 border-b border-zinc-800 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="pl-10 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-600"
                data-testid="conversation-search"
              />
            </div>
            <div className="flex gap-1">
              <Button
                variant={filterHandoff === 'all' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilterHandoff('all')}
                className={filterHandoff === 'all' ? 'bg-violet-600 hover:bg-violet-500 text-white' : 'text-zinc-400 hover:text-zinc-100'}
                data-testid="filter-all"
              >
                All
              </Button>
              <Button
                variant={filterHandoff === 'handoff' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilterHandoff('handoff')}
                className={filterHandoff === 'handoff' ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'text-zinc-400 hover:text-zinc-100'}
                data-testid="filter-handoff"
              >
                <AlertCircle className="w-3 h-3 mr-1" />
                Handoff {handoffCount > 0 && `(${handoffCount})`}
              </Button>
              <Button
                variant={filterHandoff === 'active' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilterHandoff('active')}
                className={filterHandoff === 'active' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'text-zinc-400 hover:text-zinc-100'}
                data-testid="filter-active"
              >
                Active
              </Button>
            </div>
          </div>
          <ScrollArea className="flex-1">
            {filteredConversations.length === 0 ? (
              <div className="p-4 text-center text-zinc-500 text-sm">
                No conversations found
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={selectedConv?.id === conv.id}
                  onClick={() => selectConversation(conv)}
                />
              ))
            )}
          </ScrollArea>
        </div>

        {/* Chat Window */}
        <ChatWindow
          conversation={selectedConv}
          messages={messages}
          onSendMessage={sendMessage}
          onToggleHandoff={toggleHandoff}
        />
      </div>

      {/* Webhook Simulator Dialog */}
      <Dialog open={showSimulator} onOpenChange={setShowSimulator}>
        <DialogContent className="bg-[#18181B] border-zinc-800 text-zinc-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium text-zinc-100 font-['Outfit'] flex items-center gap-2">
              <Bot className="w-5 h-5 text-violet-400" />
              Test AI Response
            </DialogTitle>
          </DialogHeader>
          
          <p className="text-sm text-zinc-500">
            Simulate an incoming message to test how the AI responds based on your knowledge base.
          </p>
          
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm">Customer Name</Label>
                <Input
                  value={simulatorData.name}
                  onChange={(e) => setSimulatorData({...simulatorData, name: e.target.value})}
                  className="bg-zinc-900 border-zinc-800 text-zinc-100"
                  data-testid="simulator-name"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm">Channel</Label>
                <Select
                  value={simulatorData.channel}
                  onValueChange={(value) => setSimulatorData({...simulatorData, channel: value})}
                >
                  <SelectTrigger className="bg-zinc-900 border-zinc-800 text-zinc-100" data-testid="simulator-channel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-zinc-300 text-sm">Customer Message</Label>
              <Textarea
                value={simulatorData.message}
                onChange={(e) => setSimulatorData({...simulatorData, message: e.target.value})}
                placeholder="E.g., What are your business hours?"
                className="bg-zinc-900 border-zinc-800 text-zinc-100 resize-none"
                rows={3}
                data-testid="simulator-message"
              />
            </div>
            
            <Button
              onClick={simulateWebhook}
              disabled={simulatorLoading}
              className="w-full bg-violet-600 hover:bg-violet-500"
              data-testid="simulator-send-button"
            >
              {simulatorLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Test Message
                </>
              )}
            </Button>
            
            {simulatorResponse && (
              <div className="mt-4 p-4 bg-zinc-900 rounded-lg border border-zinc-800 animate-fadeIn">
                <div className="flex items-center gap-2 mb-2">
                  <Bot className="w-4 h-4 text-violet-400" />
                  <span className="text-sm font-medium text-violet-400">AI Response</span>
                  {simulatorResponse.needs_handoff && (
                    <span className="text-xs badge-warning px-2 py-0.5 rounded-full ml-auto">
                      Flagged for Handoff
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-300 whitespace-pre-wrap">{simulatorResponse.response}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Conversations;
