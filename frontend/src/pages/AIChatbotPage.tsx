import React, { useEffect, useState } from 'react';
import { Bot, Send, ShieldCheck, Video } from 'lucide-react';
import { apiRequest } from '../services/api';

export const AIChatbotPage: React.FC = () => {
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([
    {
      role: 'bot',
      text: 'Hello! I am the OFFERTRUST Fraud Shield Assistant. Ask me about upfront fee scams, suspicious HR emails, employment bonds, or QR verification.',
    },
  ]);
  const [input, setInput] = useState('');
  const [intel, setIntel] = useState<any | null>(null);
  const [deepfakeFile, setDeepfakeFile] = useState<File | null>(null);
  const [deepfakeResult, setDeepfakeResult] = useState<any | null>(null);

  useEffect(() => {
    apiRequest('/ai/scam-intelligence').then(setIntel).catch(() => {});
  }, []);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    try {
      const res = await apiRequest<{ reply: string }>('/ai/chatbot', {
        method: 'POST',
        body: JSON.stringify({ message: userMsg }),
      });
      setMessages((prev) => [...prev, { role: 'bot', text: res.reply }]);
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: 'bot', text: `Error: ${err.message}` }]);
    }
  };

  const runDeepfakeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deepfakeFile) return;
    const fd = new FormData();
    fd.append('file', deepfakeFile);
    const res = await apiRequest('/ai/deepfake-check', { method: 'POST', body: fd });
    setDeepfakeResult(res);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Fraud Shield Chatbot & Deepfake HR Prototype</h1>
        <p className="text-sm text-slate-400">
          Interactive recruitment fraud guidance, scam pattern intelligence, and prototype media authenticity screening.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chatbot */}
        <div className="glass-panel p-5 lg:col-span-2 flex flex-col h-[460px]">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Bot className="w-5 h-5 text-blue-400" />
            <span className="font-semibold text-white text-sm">Recruitment Fraud Assistant</span>
          </div>
          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="pt-3 border-t border-slate-800 flex gap-2">
            <input
              className="enterprise-input"
              placeholder="Ask e.g. 'HR asked for a refundable laptop deposit, is this real?'"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn-primary shrink-0">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right column: Scam Intel + Deepfake Prototype */}
        <div className="space-y-6">
          {intel && (
            <div className="glass-panel p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" /> Scam Pattern Intelligence
              </h2>
              <div className="space-y-2">
                {intel.top_scam_patterns.map((p: any, idx: number) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{p.pattern}</span>
                      <span className="font-mono text-blue-400">{p.share_percent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${p.share_percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={runDeepfakeCheck} className="glass-panel p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Video className="w-4 h-4 text-amber-400" /> Deepfake HR Detector (Prototype)
            </h2>
            <p className="text-xs text-slate-400">
              Simulated heuristic prototype for HR interview video/audio screening.
            </p>
            <input
              type="file"
              onChange={(e) => setDeepfakeFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-300 w-full"
            />
            <button type="submit" disabled={!deepfakeFile} className="btn-secondary w-full text-xs">
              Run Prototype Screening
            </button>
            {deepfakeResult && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                <div className="font-semibold text-emerald-400">{deepfakeResult.verdict}</div>
                <div className="text-slate-300">Score: {deepfakeResult.authenticity_score}/100</div>
                <div className="text-amber-300">{deepfakeResult.simulation_notice}</div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
