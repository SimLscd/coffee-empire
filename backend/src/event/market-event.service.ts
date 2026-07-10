import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { NarrativeEvent } from '../entities/narrative-event.entity';
import { Game } from '../entities/game.entity';
import { GameGateway } from '../game/game.gateway';
import { GAME } from '../game/game.constants';

interface OllamaMarketResponse {
  title: string;
  content: string;
  effect: 'hausse' | 'baisse';
}

const FALLBACK_EVENTS: OllamaMarketResponse[] = [
  { title: 'Sécheresse au Brésil', content: 'Une vague de chaleur sans précédent frappe les plantations brésiliennes. Les experts prévoient une chute de 30% de la production mondiale.', effect: 'hausse' },
  { title: 'Récolte record en Colombie', content: 'Les conditions climatiques idéales ont permis une récolte exceptionnelle. Les entrepôts débordent de grains de qualité.', effect: 'baisse' },
  { title: 'Grève des dockers', content: 'Le port de Santos est paralysé. Les conteneurs de café s\'accumulent sur les quais sans pouvoir être expédiés.', effect: 'hausse' },
  { title: 'Nouveau fournisseur vietnamien', content: 'Un accord commercial avec le Vietnam ouvre de nouvelles routes d\'approvisionnement. Les prix devraient se stabiliser à la baisse.', effect: 'baisse' },
  { title: 'Gel surprise en Éthiopie', content: 'Des températures anormalement basses ont endommagé les plants dans les régions productrices du Sidamo. Les cours s\'affolent.', effect: 'hausse' },
  { title: 'Surproduction mondiale', content: 'Les stocks mondiaux atteignent un niveau historique. Les traders bradent leurs réserves pour libérer de l\'espace.', effect: 'baisse' },
  { title: 'Tendance café de spécialité', content: 'L\'engouement pour le café single-origin fait grimper les prix de toutes les variétés. Les torréfacteurs se disputent les lots.', effect: 'hausse' },
  { title: 'Embargo levé', content: 'La fin des sanctions commerciales libère des milliers de tonnes de café bloquées. Le marché reprend son souffle.', effect: 'baisse' },
  { title: 'Inondations au Honduras', content: 'Les pluies torrentielles détruisent des hectares de plantations. La communauté internationale s\'inquiète pour la prochaine récolte.', effect: 'hausse' },
  { title: 'Innovation agricole', content: 'Une nouvelle technique de culture permet de doubler le rendement par hectare. Les premiers résultats sont spectaculaires.', effect: 'baisse' },
  { title: 'Spéculation sur les marchés', content: 'Les fonds d\'investissement misent massivement sur le café. La bulle spéculative fait monter les prix artificiellement.', effect: 'hausse' },
  { title: 'Accords de libre-échange', content: 'Un traité commercial supprime les taxes douanières sur le café importé. Les consommateurs devraient en profiter rapidement.', effect: 'baisse' },
];

@Injectable()
export class MarketEventService {
  private readonly logger = new Logger(MarketEventService.name);
  private lastEventTime = new Map<number, number>();
  private nextCooldown = new Map<number, number>();
  private isGenerating = new Set<number>();

  constructor(
    @InjectRepository(NarrativeEvent)
    private readonly eventRepo: Repository<NarrativeEvent>,
    private readonly gateway: GameGateway,
  ) {}

  async getActiveMarketEvent(gameId: number): Promise<NarrativeEvent | null> {
    return this.eventRepo.findOne({
      where: {
        gameId,
        category: 'market',
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });
  }

  async maybeGenerateMarketEvent(game: Game): Promise<void> {
    const now = Date.now();
    const gameId = game.id;

    // Prevent concurrent generation (Ollama can be slow)
    if (this.isGenerating.has(gameId)) return;

    // Check if there's already an active market event
    const active = await this.getActiveMarketEvent(gameId);
    if (active) return;

    // Check cooldown
    const lastTime = this.lastEventTime.get(gameId) ?? 0;
    const cooldown = this.nextCooldown.get(gameId) ?? this.randomCooldown();
    if (now - lastTime < cooldown * 1000) return;

    // Generate a new market event
    this.isGenerating.add(gameId);
    try {
      const eventData = await this.generateMarketEvent(game);
      const duration = this.randomDuration();
      const expiresAt = new Date(Date.now() + duration * 1000);
      const priceMultiplier = this.calculateMultiplier(eventData.effect);

      const event = this.eventRepo.create({
        gameId,
        category: 'market',
        triggerType: 'market_event',
        triggerValue: eventData.effect,
        title: eventData.title,
        content: eventData.content,
        priceMultiplier,
        duration,
        expiresAt,
      });
      await this.eventRepo.save(event);

      this.lastEventTime.set(gameId, now);
      this.nextCooldown.set(gameId, this.randomCooldown());

      this.gateway.sendEventToPlayer(game.playerId, {
        id: event.id,
        category: 'market',
        triggerType: 'market_event',
        title: event.title,
        content: event.content,
        priceMultiplier: event.priceMultiplier,
        duration: event.duration,
        expiresAt: event.expiresAt,
        createdAt: event.createdAt,
      });

      this.logger.log(`Market event for game ${gameId}: "${eventData.title}" (${eventData.effect}, ×${priceMultiplier})`);
    } catch (err) {
      this.logger.error(`Failed to generate market event: ${(err as Error).message}`);
    } finally {
      this.isGenerating.delete(gameId);
    }
  }

  private async generateMarketEvent(game: Game): Promise<OllamaMarketResponse> {
    try {
      return await this.callOllama(game);
    } catch {
      return this.fallbackEvent();
    }
  }

  private async callOllama(game: Game): Promise<OllamaMarketResponse> {
    const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2';

    const prompt = `Tu es un journaliste économique spécialisé dans le marché du café.
Génère un événement marché aléatoire qui affecte le prix des grains de café.

Réponds UNIQUEMENT en JSON valide avec ce format exact :
{"title":"Titre court (max 5 mots)","content":"Description narrative (2-3 phrases, ton journalistique, légèrement humoristique)","effect":"hausse"}

Le champ "effect" doit être soit "hausse" soit "baisse".

Exemples de thèmes : météo, géopolitique, tendances, offre/demande.

Contexte du joueur :
- Cafés produits : ${game.totalCoffeesProduced}
- Baristas : ${game.baristas?.length ?? 0}
- Phase : ${game.phase}

Sois créatif et varié. Réponds en français. UNIQUEMENT le JSON, rien d'autre.`;

    // Timeout guard: don't let a slow/frozen Ollama hang the request
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    let response: Response;
    try {
      response = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ollamaModel,
          prompt,
          stream: false,
          options: { temperature: 0.9, num_predict: 200 },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) throw new Error('Ollama not available');

    const data = (await response.json()) as { response: string };
    const raw = data.response.trim();

    // Extract JSON from response (Ollama might add extra text)
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');

    const parsed = JSON.parse(jsonMatch[0]) as OllamaMarketResponse;
    if (!parsed.title || !parsed.content || !['hausse', 'baisse'].includes(parsed.effect)) {
      throw new Error('Invalid response format');
    }

    return parsed;
  }

  private fallbackEvent(): OllamaMarketResponse {
    return FALLBACK_EVENTS[Math.floor(Math.random() * FALLBACK_EVENTS.length)];
  }

  private calculateMultiplier(effect: string): number {
    if (effect === 'hausse') {
      const { MARKET_EVENT_PRICE_HAUSSE_MIN: min, MARKET_EVENT_PRICE_HAUSSE_MAX: max } = GAME;
      return Math.round((min + Math.random() * (max - min)) * 100) / 100;
    }
    const { MARKET_EVENT_PRICE_BAISSE_MIN: min, MARKET_EVENT_PRICE_BAISSE_MAX: max } = GAME;
    return Math.round((min + Math.random() * (max - min)) * 100) / 100;
  }

  private randomCooldown(): number {
    const { MARKET_EVENT_COOLDOWN_MIN: min, MARKET_EVENT_COOLDOWN_MAX: max } = GAME;
    return min + Math.random() * (max - min);
  }

  private randomDuration(): number {
    const { MARKET_EVENT_DURATION_MIN: min, MARKET_EVENT_DURATION_MAX: max } = GAME;
    return Math.round(min + Math.random() * (max - min));
  }
}
