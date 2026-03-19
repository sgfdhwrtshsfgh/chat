import React, { useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, ArrowRight } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { Button, Input } from "@/components/ui";

export default function Login() {
  const { setUsername } = useUser();
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setIsSubmitting(true);
    // Slight delay for smooth animation transition
    setTimeout(() => {
      setUsername(name);
    }, 400);
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center relative overflow-hidden bg-background">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src={`${import.meta.env.BASE_URL}images/login-bg.png`} 
          alt="Abstract dark background" 
          className="w-full h-full object-cover opacity-60 mix-blend-screen"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/20" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md p-6 z-10"
      >
        <div className="bg-card/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-black/50 relative overflow-hidden">
          {/* Decorative glow inside card */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-accent/20 rounded-full blur-3xl" />

          <div className="relative z-10 flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 mb-6 transform rotate-3">
              <MessageSquare className="w-8 h-8 text-primary-foreground -rotate-3" />
            </div>
            <h1 className="text-3xl font-display font-bold text-white mb-2">Welcome to Nexus</h1>
            <p className="text-muted-foreground">Enter your name to join the global chat room.</p>
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 flex flex-col gap-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-white/80 ml-1">
                Display Name
              </label>
              <Input
                id="name"
                type="text"
                placeholder="e.g. Alex, Neon_Ninja..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-14 text-base bg-black/20 border-white/10 focus-visible:border-primary/50 focus-visible:bg-black/40 text-white placeholder:text-white/30"
                maxLength={50}
                autoFocus
              />
            </div>
            <Button 
              type="submit" 
              size="lg" 
              disabled={!name.trim() || isSubmitting}
              className="mt-2 w-full font-bold group relative overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                Join Chat
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
              {/* Button inner glow on hover */}
              <div className="absolute inset-0 bg-gradient-to-r from-accent/0 via-white/20 to-accent/0 opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-100%] group-hover:translate-x-[100%] duration-1000 ease-in-out" />
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
