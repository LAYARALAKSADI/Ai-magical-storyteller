import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AIService {
  // Use a stable, free Gemini model
  private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
  
  constructor(private http: HttpClient) {}

  generateStory(context: string, playerAction: string): Observable<any> {
    const prompt = `You are Princess Buttercup, a sweet, gentle, and magical fairy-tale storyteller for a young girl.

The heroine of the story just did or said: "${playerAction}"

Write 2-3 magical, GIRLY, SWEET sentences continuing her adventure. 

RULES:
- Use words like: sparkle, glitter, magical, enchanting, butterfly, fairy, crystal, rainbow, dreamy, soft, gentle, loving, kind, brave, sweet, precious
- Include a magical creature (fairy, unicorn, butterfly dragon, talking animal)
- Keep it POSITIVE and HEARTWARMING - NEVER scary or dark
- Focus on friendship, kindness, courage, believing in yourself
- End with a gentle question like "What magical thing will you do next, sweet friend?"

Write the story directly - no labels, no quotes around the response. Just the story.`;

    // If no API key is provided, skip the call and use fallback immediately
    if (!environment.geminiApiKey || environment.geminiApiKey === 'YOUR_API_KEY_HERE') {
      console.warn('No valid Gemini API key – using fallback responses.');
      return of(this.getFallbackResponse(playerAction));
    }

    return this.http.post(
      `${this.apiUrl}?key=${environment.geminiApiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 200,
          topP: 0.95
        }
      }
    ).pipe(
      timeout(10000), // 10 second timeout
      catchError(error => {
        console.error('Gemini API error:', error);
        // Fallback to beautiful local responses
        return of(this.getFallbackResponse(playerAction));
      })
    );
  }

  // Beautiful, girly fallback responses (used when API fails or is missing)
  private getFallbackResponse(action: string): any {
    const lowerAction = action.toLowerCase();
    const responses: { [key: string]: any } = {
      'bagel': { candidates: [{ content: { parts: [{ text: '🌸✨ *You tear off the RED petal and make your wish!* ✨🌸\n\nPOOF! Warm, cinnamon‑scented bagels appear in your basket, sprinkled with rainbow sugar. "Oh, thank you!" you laugh, hugging your treats. But a soft voice whispers, "Six petals remain… use them wisely, sweet girl." 🥯💕\n\nWhat will you wish for next, dear Zhenya?' }] } }] },
      'vase': { candidates: [{ content: { parts: [{ text: '💙✨ *You tear off the BLUE petal!* ✨💙\n\nWith a gentle *ping!*, the broken vase pieces fly together like a puzzle, mending perfectly – now decorated with tiny crystal flowers. Your mother’s eyes widen with wonder. "Thank you, my clever girl." Five petals still glow on your magic flower. 🔮\n\nWhat magic will you weave now?' }] } }] },
      'north': { candidates: [{ content: { parts: [{ text: '❄️🧊 *You tear off the GREEN petal!* 🧊❄️\n\nWHOOSH! Snow whirls around you – you’re at the real North Pole! Friendly polar bears wave, and the northern lights dance in pink and purple. "Brrr! It’s beautiful but freezing!" you shiver. Time to wish yourself home! 🐻‍❄️💙\n\nFour petals left… what will your kind heart choose?' }] } }] },
      'toy': { candidates: [{ content: { parts: [{ text: '🧸🎠 *You tear off the YELLOW petal!* 🎠🧸\n\nSuddenly, dolls dance, trains choo‑choo, and teddy bears tumble from everywhere! Toys pile up like a mountain – too many! "Send them back, please!" you giggle, using another petal. You learned: too many things don’t bring happiness. 😅💕\n\nThree petals remain. What truly matters to you?' }] } }] },
      'help': { candidates: [{ content: { parts: [{ text: '💗🌈 *You tear off the VIOLET petal – your last wish!* 🌈💗\n\nYou see a boy named Vitya sitting sadly, his leg in a cast. Instead of wishing for yourself, you whisper, "Fly, fly little petal… make Vitya healthy and strong!"\n\n✨✨✨ Golden light wraps around him – he jumps up, healed! "Thank you! Let’s be friends forever!" You run and play all day. 💕\n\n**The best magic is kindness.** The old woman smiles from the garden. You gained something more precious than any wish – a true friend. 🌸💖' }] } }] },
      'friend': { candidates: [{ content: { parts: [{ text: '🦋💕 *You tear off the INDIGO petal!* 💕🦋\n\nThe flower glows warmly as you wish for a friend. Across the meadow, a shy girl with a flower in her hair waves. "I was lonely too," she says softly. You spend the day making daisy chains, sharing secrets, and laughing. 👭🌸\n\nThis simple wish brought more joy than any toy. What will you do with your remaining petals, kind‑hearted Zhenya? ✨' }] } }] },
      'smile': { candidates: [{ content: { parts: [{ text: '🌟💛 *You tear off the ORANGE petal!* 💛🌟\n\nYou wish to make someone smile. An elderly woman struggles with heavy bags – you help her carry them. Her face lights up with the warmest smile! "Bless you, dear child," she says, giving you a small crystal heart that glows with kindness. 💎💕\n\nYour heart feels fuller than any treasure. What other goodness will you spread with your magic flower? 🌸' }] } }] }
    };

    for (const key of Object.keys(responses)) {
      if (lowerAction.includes(key)) {
        return responses[key];
      }
    }

    // Default magical fallback
    return {
      candidates: [{
        content: {
          parts: [{
            text: '🌸✨ *You hold the magic flower, its seven petals glowing like a rainbow...* ✨🌸\n\n"Fly, fly little petal…" you whisper. The air shimmers with sparkling light. What kind wish will you make, dear Zhenya? Remember, the truest magic comes from a generous heart. 💖\n\nWhat would you like to do next, sweet friend? 🦋'
          }]
        }
      }]
    };
  }
}