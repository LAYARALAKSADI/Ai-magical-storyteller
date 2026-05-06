import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from '@angular/fire/auth';
import { AIService } from './services/ai.service';

interface StoryEntry {
  type: 'dm' | 'player';
  text: string;
}

interface InventoryItem {
  name: string;
  quantity: number;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  private auth = inject(Auth);
  private currentSubscription: Subscription | null = null;
  private safetyTimeout: any = null;

  storyHistory: StoryEntry[] = [];
  inventory: InventoryItem[] = [];
  playerAction: string = '';
  isLoading: boolean = false;
  isLoggedIn: boolean = false;
  username: string = '';
  showAuthModal: boolean = false;
  authModalMode: 'login' | 'register' = 'login';
  petalsLeft: number = 7;

  loginData = { email: '', password: '' };
  registerData = { email: '', username: '', password: '' };

  quickActions = [
    { emoji: '🥯', text: 'Wish for your bagels back', command: 'I wish for my bagels to come back' },
    { emoji: '🏺', text: 'Fix a broken vase', command: 'I wish to fix the broken vase' },
    { emoji: '🧊', text: 'Visit the North Pole', command: 'I wish to go to the North Pole' },
    { emoji: '🧸', text: 'Wish for all the toys', command: 'I wish for all the toys in the world' },
    { emoji: '💕', text: 'Help a boy with a hurt leg', command: 'I wish to help the boy walk again' },
    { emoji: '🌸', text: 'Make a kind wish', command: 'I wish to make someone smile today' },
    { emoji: '🦋', text: 'Wish for friendship', command: 'I wish for a true friend' },
    { emoji: '✨', text: 'Use the last petal wisely', command: 'I use my last petal to help others' }
  ];

  constructor(private aiService: AIService) {}

  ngOnInit() {
    this.startNewGame();
  }

  startNewGame() {
    this.cancelCurrentRequest();
    this.petalsLeft = 7;

    this.storyHistory = [{
      type: 'dm',
      text: '🌸 THE FLOWER WITH SEVEN COLORS 🌸\n\nA little girl named Zhenya was sent to buy bagels. But a naughty dog ate them all! Crying, she chased the dog and found herself in a secret enchanted garden.\n\nThere, a kind old woman gave her a beautiful flower with seven colorful petals — red, orange, yellow, green, blue, indigo, and violet.\n\n"This is a magic flower," the woman said. "Each petal grants one wish. To make a wish, tear a petal and say:\n\n🌸 "Fly, fly little petal,\nRound the earth and back again,\nTouch the ground and in the sky,\nMake my wish come true — oh my!" 🌸\n\nWhat will you wish for first, dear Zhenya? 💖'
    }];

    this.inventory = [
      { name: '🌸 Magic Flower (7 Petals)', quantity: 1, icon: '🌸' },
      { name: '🥯 Empty Bagel Bag', quantity: 1, icon: '🥯' }
    ];
  }

  private cancelCurrentRequest() {
    if (this.currentSubscription) {
      this.currentSubscription.unsubscribe();
      this.currentSubscription = null;
    }
    if (this.safetyTimeout) {
      clearTimeout(this.safetyTimeout);
      this.safetyTimeout = null;
    }
  }

  submitAction() {
    if (!this.playerAction.trim()) return;

    if (this.isLoading) {
      this.cancelCurrentRequest();
      this.isLoading = false;
    }

    this.storyHistory.push({ type: 'player', text: this.playerAction });
    this.isLoading = true;
    const recentContext = this.storyHistory.slice(-4).map(e => e.text).join(' ');

    this.safetyTimeout = setTimeout(() => {
      if (this.isLoading) {
        console.log('Safety timeout triggered');
        this.storyHistory.push({
          type: 'dm',
          text: '🌸 The magic sparkles are gathering... The fairy dust is still settling! 🌸\n\nLet me try again - what would you like to wish for, sweet Zhenya? 💕'
        });
        this.isLoading = false;
        this.playerAction = '';
        this.cancelCurrentRequest();
        setTimeout(() => this.scrollToBottom(), 100);
      }
    }, 15000);

    this.currentSubscription = this.aiService.generateStory(recentContext, this.playerAction).subscribe({
      next: (response: any) => {
        if (this.safetyTimeout) clearTimeout(this.safetyTimeout);
        let aiText = '';
        if (response.candidates?.[0]?.content?.parts?.[0]?.text) {
          aiText = response.candidates[0].content.parts[0].text;
        } else if (response.choices?.[0]?.message?.content) {
          aiText = response.choices[0].message.content;
        } else if (response.generated_text) {
          aiText = response.generated_text;
        } else {
          aiText = '🌸 A petal glows with warm light as your wish takes flight! 🌸\n\nWhat will you wish for next, dear Zhenya? 💕';
        }

        if (this.petalsLeft > 0) {
          this.petalsLeft--;
          const flowerItem = this.inventory.find(i => i.name.includes('Magic Flower'));
          if (flowerItem) flowerItem.name = `🌸 Magic Flower (${this.petalsLeft} Petals)`;

          if (this.petalsLeft === 0) {
            aiText += '\n\n✨🌸 The magic flower has no petals left. 🌸✨\n\nBut you learned something wonderful today — the best magic comes from kindness, friendship, and a generous heart. The old woman smiles from the enchanted garden, knowing you discovered the true secret of the seven-colored flower. 💕\n\nWhat a beautiful adventure you\'ve had, dear Zhenya! 🦋';
          } else if (this.petalsLeft === 1) {
            aiText += '\n\n💕 You have ONE petal left... Use it wisely! 💕';
          }
        }

        this.storyHistory.push({ type: 'dm', text: aiText });
        this.checkForItemPickup(aiText);
        this.isLoading = false;
        this.playerAction = '';
        this.currentSubscription = null;
        setTimeout(() => this.scrollToBottom(), 100);
      },
      error: (error) => {
        if (this.safetyTimeout) clearTimeout(this.safetyTimeout);
        console.error('AI Error:', error);
        this.storyHistory.push({
          type: 'dm',
          text: '✨ The magic sparkles are gathering... Let me try that wish again with extra fairy dust! ✨\n\nWhat would you like to wish for, dear Zhenya? 🦋'
        });
        this.isLoading = false;
        this.playerAction = '';
        this.currentSubscription = null;
        setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  quickAction(command: string) {
    if (this.isLoading) {
      this.cancelCurrentRequest();
      this.isLoading = false;
    }
    this.playerAction = command;
    this.submitAction();
  }

  checkForItemPickup(text: string) {
    const magicalItems = [
      { name: '🦋 Crystal Butterfly', keyword: 'butterfly' },
      { name: '💎 Sparkle Gem', keyword: 'gem' },
      { name: '🧪 Fairy Dust', keyword: 'dust' },
      { name: '🌸 Enchanted Petal', keyword: 'petal' },
      { name: '🦄 Unicorn Hair', keyword: 'unicorn' },
      { name: '✨ Starlight Drop', keyword: 'star' },
      { name: '🍄 Glowing Mushroom', keyword: 'mushroom' },
      { name: '🎀 Magic Ribbon', keyword: 'ribbon' },
      { name: '💕 Friendship Medal', keyword: 'friend' },
      { name: '🥯 Fresh Bagels', keyword: 'bagel' }
    ];
    const lowerText = text.toLowerCase();
    for (const item of magicalItems) {
      if (lowerText.includes(item.keyword)) {
        const existing = this.inventory.find(i => i.name === item.name);
        if (existing) existing.quantity++;
        else this.inventory.push({ name: item.name, quantity: 1, icon: item.name.charAt(0) });
        break;
      }
    }
  }

  scrollToBottom() {
    setTimeout(() => {
      const storyElement = document.querySelector('.story-text');
      if (storyElement) storyElement.scrollTop = storyElement.scrollHeight;
    }, 100);
  }

  resetGame() {
    this.cancelCurrentRequest();
    this.isLoading = false;
    this.startNewGame();
  }

  openLoginModal() { this.authModalMode = 'login'; this.showAuthModal = true; }
  openRegisterModal() { this.authModalMode = 'register'; this.showAuthModal = true; }
  closeAuthModal() { this.showAuthModal = false; this.cancelCurrentRequest(); }
  switchAuthMode(mode: 'login' | 'register') { this.authModalMode = mode; }

  async onSubmitAuth() {
    this.cancelCurrentRequest();
    try {
      if (this.authModalMode === 'login') {
        const userCred = await signInWithEmailAndPassword(this.auth, this.loginData.email, this.loginData.password);
        const emailName = userCred.user.email?.split('@')[0] || 'Hero';
        this.isLoggedIn = true;
        this.username = emailName;
        this.storyHistory.push({ type: 'dm', text: `💖 "Welcome back, sweet ${emailName}! The enchanted garden has missed you so much!" 💖\n\nThe old woman smiles warmly. "The magic flower still has petals waiting for your kind wishes!" 🦋` });
      } else {
        const userCred = await createUserWithEmailAndPassword(this.auth, this.registerData.email, this.registerData.password);
        const emailName = userCred.user.email?.split('@')[0] || 'Hero';
        const chosenName = this.registerData.username || emailName;
        this.isLoggedIn = true;
        this.username = chosenName;
        this.storyHistory.push({ type: 'dm', text: `🎀 "A new heroine joins our magical fairy tale! Welcome, ${chosenName}!" 🎀\n\nThe fairies throw a tiny celebration, sprinkling you with sparkle dust. "The Flower with Seven Colors awaits your kind heart!" 💕` });
        this.inventory.push({ name: '👑 Sparkle Crown', quantity: 1, icon: '👑' });
      }
      this.showAuthModal = false;
      this.loginData = { email: '', password: '' };
      this.registerData = { email: '', username: '', password: '' };
    } catch (error: any) {
      console.error('Auth error:', error);
      let errorMessage = '🌸 Something went wrong. Please try again.';
      if (error.code === 'auth/user-not-found') errorMessage = '🌸 No account found with this email. Please sign up first.';
      else if (error.code === 'auth/wrong-password') errorMessage = '🌸 Incorrect password. Please try again.';
      else if (error.code === 'auth/email-already-in-use') errorMessage = '🌸 This email is already registered. Please login instead.';
      else if (error.code === 'auth/invalid-email') errorMessage = '🌸 Please enter a valid email address.';
      this.storyHistory.push({ type: 'dm', text: errorMessage });
    }
  }

  async logout() {
    await signOut(this.auth);
    this.isLoggedIn = false;
    this.username = '';
    this.storyHistory.push({ type: 'dm', text: '👋 "Farewell, dear friend! The enchanted garden will always welcome you back!" 👋\n\nThe old woman waves goodbye from the garden, leaving a trail of sparkles for your return. Your magic flower waits for you... ✨' });
  }
}