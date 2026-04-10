import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  MessageSquare, 
  Send, 
  ArrowLeft,
  User,
  Bot,
  Loader2,
  Calendar,
  Phone
} from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { useNavigate } from 'react-router-dom';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const MessageBubble = ({ message, isUser }) => {
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex items-end gap-2 max-w-[80%] ${isUser ? 'flex-row-reverse' : ''}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser ? 'bg-violet-600' : 'bg-zinc-700'
        }`}>
          {isUser ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
        </div>
        <div className={`px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-violet-600 text-white rounded-br-md' 
            : 'bg-zinc-800 text-zinc-100 rounded-bl-md'
        }`}>
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          <p className={`text-xs mt-1 ${isUser ? 'text-violet-200' : 'text-zinc-500'}`}>
            {format(new Date(message.created_at), 'h:mm a')}
          </p>
        </div>
      </div>
    </div>
  );
};

const ClientMode = () => {
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);
  const [clientInfo, setClientInfo] = useState({
    name: 'Test Client',
    phone: '+1555' + Math.floor(Math.random() * 10000000).toString().padStart(7, '0'),
    channel: 'whatsapp'
  });
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startConversation = () => {
    if (!clientInfo.name.trim()) return;
    setStarted(true);
    // Add welcome message
    setMessages([{
      id: 'welcome',
      content: `Hello! Welcome to our business. How can I help you today?\n\nYou can ask me about:\n• Business hours and location\n• Our services and pricing\n• Book an appointment`,
      sender: 'ai',
      created_at: new Date().toISOString()
    }]);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || loading) return;
    
    const userMsg = {
      id: 'user-' + Date.now(),
      content: newMessage,
      sender: 'user',
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setNewMessage('');
    setLoading(true);
    
    try {
      const endpoint = clientInfo.channel === 'whatsapp' 
        ? '/api/webhook/whatsapp' 
        : '/api/webhook/instagram';
      
      const { data } = await axios.post(`${API_URL}${endpoint}`, {
        phone: clientInfo.phone,
        name: clientInfo.name,
        message: newMessage,
        channel: clientInfo.channel
      });
      
      if (data.response) {
        const aiMsg = {
          id: 'ai-' + Date.now(),
          content: data.response,
          sender: 'ai',
          created_at: new Date().toISOString()
        };
        setMessages(prev => [...prev, aiMsg]);
        
        if (data.needs_handoff) {
          const handoffMsg = {
            id: 'system-' + Date.now(),
            content: '⚠️ This conversation has been flagged for human review. A team member will assist you shortly.',
            sender: 'system',
            created_at: new Date().toISOString()
          };
          setMessages(prev => [...prev, handoffMsg]);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMsg = {
        id: 'error-' + Date.now(),
        content: 'Sorry, there was an error processing your message. Please try again.',
        sender: 'ai',
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!started) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/dashboard')}
            className="mb-6 text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-8">
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="w-12 h-12 bg-violet-600 rounded-full flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
            </div>
            
            <h1 className="text-2xl font-medium text-center text-zinc-100 mb-2 font-['Outfit']">
              Client Mode
            </h1>
            <p className="text-sm text-zinc-500 text-center mb-8">
              Test the AI as if you were a real customer
            </p>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm">Your Name</Label>
                <Input
                  value={clientInfo.name}
                  onChange={(e) => setClientInfo({...clientInfo, name: e.target.value})}
                  placeholder="Enter your name"
                  className="bg-zinc-900 border-zinc-800 text-zinc-100"
                  data-testid="client-name-input"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm">Phone Number</Label>
                <Input
                  value={clientInfo.phone}
                  onChange={(e) => setClientInfo({...clientInfo, phone: e.target.value})}
                  placeholder="+1234567890"
                  className="bg-zinc-900 border-zinc-800 text-zinc-100"
                  data-testid="client-phone-input"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm">Channel</Label>
                <Select
                  value={clientInfo.channel}
                  onValueChange={(value) => setClientInfo({...clientInfo, channel: value})}
                >
                  <SelectTrigger className="bg-zinc-900 border-zinc-800 text-zinc-100" data-testid="client-channel-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="whatsapp">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        WhatsApp
                      </span>
                    </SelectItem>
                    <SelectItem value="instagram">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-pink-500"></span>
                        Instagram
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button
                onClick={startConversation}
                className="w-full bg-violet-600 hover:bg-violet-500 text-white mt-4"
                data-testid="start-conversation-button"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Start Conversation
              </Button>
            </div>
            
            <div className="mt-6 p-4 bg-zinc-900/50 rounded-lg border border-zinc-800">
              <p className="text-xs text-zinc-500 mb-2">💡 Try asking:</p>
              <ul className="text-xs text-zinc-400 space-y-1">
                <li>• "What are your business hours?"</li>
                <li>• "I want to book a consultation for tomorrow at 2pm"</li>
                <li>• "What services do you offer?"</li>
                <li>• "Where are you located?"</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] flex flex-col">
      {/* Header */}
      <div className="bg-[#18181B] border-b border-zinc-800 p-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setStarted(false)}
              className="text-zinc-400 hover:text-zinc-100"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="w-10 h-10 bg-violet-600 rounded-full flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-medium text-zinc-100">Business Assistant</h2>
              <p className="text-xs text-zinc-500 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                Online
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Phone className="w-3 h-3" />
            {clientInfo.phone}
            <span className={`ml-2 px-2 py-0.5 rounded-full ${
              clientInfo.channel === 'whatsapp' ? 'badge-whatsapp' : 'badge-instagram'
            }`}>
              {clientInfo.channel}
            </span>
          </div>
        </div>
      </div>
      
      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="max-w-2xl mx-auto">
          {messages.map((msg) => (
            msg.sender === 'system' ? (
              <div key={msg.id} className="flex justify-center my-4">
                <div className="bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg px-4 py-2 text-sm">
                  {msg.content}
                </div>
              </div>
            ) : (
              <MessageBubble 
                key={msg.id} 
                message={msg} 
                isUser={msg.sender === 'user'} 
              />
            )
          ))}
          {loading && (
            <div className="flex justify-start mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-zinc-800 rounded-2xl rounded-bl-md px-4 py-3">
                  <Loader2 className="w-5 h-5 text-zinc-400 animate-spin" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>
      
      {/* Input */}
      <div className="bg-[#18181B] border-t border-zinc-800 p-4">
        <div className="max-w-2xl mx-auto flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-600"
            disabled={loading}
            data-testid="client-message-input"
          />
          <Button 
            onClick={sendMessage}
            disabled={loading || !newMessage.trim()}
            className="bg-violet-600 hover:bg-violet-500"
            data-testid="client-send-button"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ClientMode;
