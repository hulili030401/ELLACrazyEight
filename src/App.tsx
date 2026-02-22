import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  RotateCcw, 
  Hand as HandIcon, 
  Info, 
  ChevronRight,
  AlertCircle,
  Layers
} from 'lucide-react';
import { Suit, Rank, CardData, GameStatus } from './types';
import { 
  createDeck, 
  shuffle, 
  getSuitSymbol, 
  getSuitColor, 
  SUITS 
} from './constants';

// --- Components ---

interface CardProps {
  key?: React.Key;
  card: CardData;
  isFaceDown?: boolean;
  onClick?: () => void;
  isPlayable?: boolean;
  className?: string;
}

const Card = ({ 
  card, 
  isFaceDown = false, 
  onClick, 
  isPlayable = false,
  className = "" 
}: CardProps) => {
  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.5, opacity: 0, y: -50 }}
      whileHover={isPlayable ? { y: -15, scale: 1.05 } : {}}
      onClick={isPlayable ? onClick : undefined}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 rounded-lg card-shadow cursor-pointer select-none
        ${isFaceDown ? 'bg-indigo-700 border-4 border-white' : 'bg-white text-black'}
        ${isPlayable ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-emerald-900' : ''}
        flex flex-col items-center justify-center transition-all duration-200
        ${className}
      `}
    >
      {isFaceDown ? (
        <div className="w-full h-full flex items-center justify-center opacity-20">
          <Layers size={40} className="text-white" />
        </div>
      ) : (
        <>
          <div className={`absolute top-1 left-2 font-bold text-lg ${getSuitColor(card.suit)}`}>
            {card.rank}
          </div>
          <div className={`text-4xl ${getSuitColor(card.suit)}`}>
            {getSuitSymbol(card.suit)}
          </div>
          <div className={`absolute bottom-1 right-2 font-bold text-lg rotate-180 ${getSuitColor(card.suit)}`}>
            {card.rank}
          </div>
        </>
      )}
    </motion.div>
  );
};

const SuitPicker = ({ onSelect }: { onSelect: (suit: Suit) => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <div className="bg-white p-8 rounded-2xl shadow-2xl text-black max-w-sm w-full">
        <h2 className="text-2xl font-bold mb-6 text-center">选择一个花色</h2>
        <div className="grid grid-cols-2 gap-4">
          {SUITS.map(suit => (
            <button
              key={suit}
              onClick={() => onSelect(suit)}
              className={`
                p-6 rounded-xl border-2 border-gray-100 hover:border-emerald-500 hover:bg-emerald-50 
                transition-all flex flex-col items-center gap-2
              `}
            >
              <span className={`text-4xl ${getSuitColor(suit)}`}>{getSuitSymbol(suit)}</span>
              <span className="text-sm font-semibold uppercase tracking-wider">{suit}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

const GameOverModal = ({ status, onRestart }: { status: GameStatus, onRestart: () => void }) => {
  const isWin = status === 'WON';
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
    >
      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white p-10 rounded-3xl shadow-2xl text-black text-center max-w-md w-full mx-4"
      >
        <div className={`inline-flex p-4 rounded-full mb-6 ${isWin ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'}`}>
          {isWin ? <Trophy size={48} /> : <AlertCircle size={48} />}
        </div>
        <h2 className="text-4xl font-black mb-2">{isWin ? '恭喜获胜!' : '遗憾落败...'}</h2>
        <p className="text-gray-600 mb-8">
          {isWin ? '你成功清空了所有手牌，你是真正的疯狂 8 点大师！' : 'AI 抢先一步清空了手牌，再接再厉吧。'}
        </p>
        <button
          onClick={onRestart}
          className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
        >
          <RotateCcw size={20} />
          重新开始
        </button>
      </motion.div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  console.log("App rendering...");
  const [deck, setDeck] = useState<CardData[]>([]);
  const [playerHand, setPlayerHand] = useState<CardData[]>([]);
  const [aiHand, setAiHand] = useState<CardData[]>([]);
  const [discardPile, setDiscardPile] = useState<CardData[]>([]);
  const [currentTurn, setCurrentTurn] = useState<'PLAYER' | 'AI'>('PLAYER');
  const [status, setStatus] = useState<GameStatus>('WAITING');
  const [activeSuit, setActiveSuit] = useState<Suit | null>(null);
  const [message, setMessage] = useState<string>("欢迎来到曹梓萱疯狂 8 点！");

  const initGame = useCallback(() => {
    try {
      console.log("Initializing game...");
      const fullDeck = shuffle(createDeck());
      const pHand = fullDeck.splice(0, 8);
      const aHand = fullDeck.splice(0, 8);
      
      // Find a non-8 card for the start of discard pile
      let firstDiscardIndex = 0;
      while (firstDiscardIndex < fullDeck.length && fullDeck[firstDiscardIndex].rank === Rank.EIGHT) {
        firstDiscardIndex++;
      }
      
      if (firstDiscardIndex >= fullDeck.length) {
        // Fallback if somehow no non-8 cards left (impossible with 52 cards)
        firstDiscardIndex = 0;
      }

      const firstDiscard = fullDeck.splice(firstDiscardIndex, 1)[0];

      setDeck(fullDeck);
      setPlayerHand(pHand);
      setAiHand(aHand);
      setDiscardPile([firstDiscard]);
      setActiveSuit(firstDiscard.suit);
      setCurrentTurn('PLAYER');
      setStatus('PLAYING');
      setMessage("你的回合，请出牌或摸牌。");
      console.log("Game initialized successfully.");
    } catch (error) {
      console.error("Failed to initialize game:", error);
      setMessage("游戏初始化失败，请刷新页面重试。");
    }
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const topCard = discardPile[discardPile.length - 1];

  const isCardPlayable = useCallback((card: CardData) => {
    if (card.rank === Rank.EIGHT) return true;
    if (activeSuit && card.suit === activeSuit) return true;
    if (card.rank === topCard.rank) return true;
    return false;
  }, [topCard, activeSuit]);

  const checkWin = useCallback((hand: CardData[], turn: 'PLAYER' | 'AI') => {
    if (hand.length === 0) {
      setStatus(turn === 'PLAYER' ? 'WON' : 'LOST');
      return true;
    }
    return false;
  }, []);

  const handlePlayCard = (card: CardData, isPlayer: boolean) => {
    if (isPlayer && (currentTurn !== 'PLAYER' || status !== 'PLAYING')) return;
    
    const hand = isPlayer ? playerHand : aiHand;
    const setHand = isPlayer ? setPlayerHand : setAiHand;
    
    const newHand = hand.filter(c => c.id !== card.id);
    setHand(newHand);
    setDiscardPile(prev => [...prev, card]);
    
    if (checkWin(newHand, isPlayer ? 'PLAYER' : 'AI')) return;

    if (card.rank === Rank.EIGHT) {
      if (isPlayer) {
        setStatus('PICKING_SUIT');
        setMessage("你打出了 8！请选择一个新的花色。");
      } else {
        // AI picks a suit (most common in its hand)
        const suitCounts: Record<string, number> = {};
        newHand.forEach(c => {
          suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
        });
        const bestSuit = (Object.keys(suitCounts).sort((a, b) => suitCounts[b] - suitCounts[a])[0] as Suit) || Suit.HEARTS;
        setActiveSuit(bestSuit);
        setMessage(`AI 打出了 8，并将花色改为 ${getSuitSymbol(bestSuit)}。`);
        setCurrentTurn('PLAYER');
      }
    } else {
      setActiveSuit(card.suit);
      if (isPlayer) {
        setCurrentTurn('AI');
        setMessage("AI 正在思考...");
      } else {
        setCurrentTurn('PLAYER');
        setMessage("你的回合。");
      }
    }
  };

  const handleDrawCard = (isPlayer: boolean) => {
    if (isPlayer && (currentTurn !== 'PLAYER' || status !== 'PLAYING')) return;
    
    if (deck.length === 0) {
      setMessage("摸牌堆已空，跳过回合。");
      setCurrentTurn(isPlayer ? 'AI' : 'PLAYER');
      return;
    }

    const newDeck = [...deck];
    const drawnCard = newDeck.pop()!;
    setDeck(newDeck);

    if (isPlayer) {
      setPlayerHand(prev => [...prev, drawnCard]);
      // If drawn card is playable, player can play it immediately or end turn? 
      // Standard rule: if you draw and can play, you can play.
      // For simplicity: just draw and switch turn if not playable, or let player decide.
      // Let's just draw and keep it player turn so they can play if possible.
      setMessage("你摸了一张牌。");
    } else {
      setAiHand(prev => [...prev, drawnCard]);
      // AI logic will handle if it can play after drawing in the AI effect
    }
  };

  // AI Logic
  useEffect(() => {
    if (currentTurn === 'AI' && status === 'PLAYING') {
      const timer = setTimeout(() => {
        const playableCards = aiHand.filter(isCardPlayable);
        
        if (playableCards.length > 0) {
          // AI plays a card. Priority: non-8 matching suit, then matching rank, then 8.
          const nonEights = playableCards.filter(c => c.rank !== Rank.EIGHT);
          const cardToPlay = nonEights.length > 0 ? nonEights[0] : playableCards[0];
          handlePlayCard(cardToPlay, false);
        } else if (deck.length > 0) {
          handleDrawCard(false);
          // After drawing, check again
          setMessage("AI 摸了一张牌。");
          // Small delay before AI ends turn if it still can't play
          setTimeout(() => {
            setCurrentTurn('PLAYER');
            setMessage("你的回合。");
          }, 1000);
        } else {
          setMessage("AI 无牌可出且摸牌堆已空，跳过回合。");
          setCurrentTurn('PLAYER');
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentTurn, aiHand, isCardPlayable, status, deck.length]);

  return (
    <div className="min-h-screen flex flex-col p-4 sm:p-8 relative overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between mb-8 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-lg backdrop-blur-md">
            <Layers className="text-emerald-300" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tighter uppercase">
            曹梓萱疯狂 8 点
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full backdrop-blur-md border border-white/5">
            <Info size={16} className="text-emerald-400" />
            <span className="text-xs font-medium text-emerald-100/80">
              规则：匹配花色或点数，8 是万能牌
            </span>
          </div>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <RotateCcw size={24} />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col items-center justify-between gap-8 max-w-6xl mx-auto w-full">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-emerald-300/60 font-mono text-xs uppercase tracking-widest">
            <ChevronRight size={14} /> AI 对手 ({aiHand.length})
          </div>
          <div className="flex flex-wrap justify-center gap-[-20px] sm:gap-[-40px]">
            <AnimatePresence>
              {aiHand.map((card, idx) => (
                <Card 
                  key={card.id} 
                  card={card} 
                  isFaceDown 
                  className="-ml-10 sm:-ml-14 first:ml-0" 
                />
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Board */}
        <div className="flex flex-col sm:flex-row items-center gap-12 sm:gap-24">
          {/* Deck */}
          <div className="flex flex-col items-center gap-4">
            <div 
              onClick={() => handleDrawCard(true)}
              className={`
                relative w-20 h-28 sm:w-24 sm:h-36 rounded-lg bg-indigo-800 border-4 border-white card-shadow cursor-pointer
                hover:scale-105 transition-transform active:scale-95
                ${deck.length === 0 ? 'opacity-20 cursor-not-allowed' : ''}
              `}
            >
              <div className="absolute inset-0 flex items-center justify-center opacity-30">
                <Layers size={40} />
              </div>
              {/* Stack effect */}
              {deck.length > 1 && <div className="absolute -top-1 -left-1 w-full h-full rounded-lg bg-indigo-900 border-4 border-white -z-10" />}
              {deck.length > 2 && <div className="absolute -top-2 -left-2 w-full h-full rounded-lg bg-indigo-950 border-4 border-white -z-20" />}
            </div>
            <span className="text-xs font-bold text-emerald-300/80 uppercase tracking-tighter">
              摸牌堆 ({deck.length})
            </span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-20 h-28 sm:w-24 sm:h-36">
              <AnimatePresence mode="popLayout">
                {discardPile.slice(-1).map((card) => (
                  <Card 
                    key={card.id} 
                    card={card} 
                    className="absolute inset-0" 
                  />
                ))}
              </AnimatePresence>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-emerald-300/80 uppercase tracking-tighter">
                弃牌堆
              </span>
              {activeSuit && (
                <div className="flex items-center gap-1 mt-1 bg-white/10 px-2 py-0.5 rounded-full">
                  <span className="text-[10px] font-bold uppercase">当前花色:</span>
                  <span className={`text-lg leading-none ${getSuitColor(activeSuit)}`}>
                    {getSuitSymbol(activeSuit)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-2 sm:gap-4 mt-auto">
          <div className="flex items-center gap-4 w-full px-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <div className="flex items-center gap-2 text-white font-bold text-sm uppercase tracking-widest whitespace-nowrap">
              <HandIcon size={16} className="text-yellow-400" /> 你的手牌 ({playerHand.length})
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>
          
          {/* Fan Layout Container */}
          <div className="relative h-48 sm:h-64 w-full flex justify-center items-end pb-12 overflow-visible">
            <AnimatePresence>
              {playerHand.map((card, index) => {
                const total = playerHand.length;
                const isTurn = currentTurn === 'PLAYER' && status === 'PLAYING';
                const isPlayable = isCardPlayable(card);
                
                // Calculate straight line position
                const angle = 0; 
                const xOffset = (index - (total - 1) / 2) * (window.innerWidth < 640 ? 35 : 50);
                const yOffset = 0;

                return (
                  <motion.div
                    key={card.id}
                    layoutId={card.id}
                    initial={{ opacity: 0, y: 100 }}
                    animate={{ 
                      opacity: 1, 
                      y: yOffset, 
                      x: xOffset, 
                      rotate: angle,
                      zIndex: index 
                    }}
                    exit={{ opacity: 0, y: -200, scale: 0.5 }}
                    whileHover={{ 
                      y: -40, 
                      scale: 1.1, 
                      zIndex: 100,
                      transition: { type: "spring", stiffness: 300 } 
                    }}
                    style={{ position: 'absolute' }}
                  >
                    <Card 
                      card={card} 
                      isPlayable={isTurn && isPlayable}
                      onClick={() => handlePlayCard(card, true)}
                      className={isTurn && isPlayable ? "shadow-[0_0_20px_rgba(250,204,21,0.4)]" : ""}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Status Bar */}
      <footer className="fixed bottom-0 left-0 right-0 p-4 bg-black/40 backdrop-blur-xl border-t border-white/10 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full animate-pulse ${currentTurn === 'PLAYER' ? 'bg-emerald-400' : 'bg-yellow-400'}`} />
            <span className="text-sm font-medium tracking-wide">
              {message}
            </span>
          </div>
          <div className="hidden sm:block text-[10px] font-mono text-white/40 uppercase tracking-[0.2em]">
            Crazy Eights Engine v1.0
          </div>
        </div>
      </footer>

      {/* Modals */}
      {status === 'PICKING_SUIT' && (
        <SuitPicker onSelect={(suit) => {
          setActiveSuit(suit);
          setStatus('PLAYING');
          setCurrentTurn('AI');
          setMessage(`你选择了 ${getSuitSymbol(suit)}。AI 正在思考...`);
        }} />
      )}

      {(status === 'WON' || status === 'LOST') && (
        <GameOverModal status={status} onRestart={initGame} />
      )}

      {/* Background Decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px] -z-10" />
    </div>
  );
}
