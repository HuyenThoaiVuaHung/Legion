import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../services/auth.service";
import { ChpData, TtData, VcnvData, VdData } from "../services/types/game";
import { Player } from "../services/types/match.data";

/**
 * MC overview screen: live snapshot of the current round question, player
 * turn/steal state and the running clock, for whoever is hosting the show.
 * Realtime pushes keep the old event names; round data is fetched over REST.
 */
@Component({
  selector: 'app-mc',
  templateUrl: './mc.component.html',
  styleUrl: './mc.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerListComponent, CountdownComponent, NgClass],
})
export class McComponent implements OnInit {
  constructor(public router: Router, public auth: AuthService) {}
  question: any = {};
  currentTime: number = 0;
  maxTime: number = 0;
  vdData?: VdData;
  vcnvData?: VcnvData;
  threeSecTimer1: number = 0;
  threeSecTimer2: number = 0;
  ttData?: TtData;
  chpData?: ChpData;
  kdTurn: any = {};
  imagePath: string = "../../../assets/images/";
  stealingPlayerIndex: number = -1;
  answerCache: string = "";
  ngOnInit(): void {
    this.auth.resetListeners();
    this.auth.socket.on("update-kd-question", (data) => {
      this.answerCache = this.question.answer;
      this.question = data;
    });
    this.auth.socket.on("update-clock", (clock) => {
      if (this.currentTime == 0) {
        this.maxTime = clock;
      }

      this.currentTime = clock;
    });
    this.auth.socket.on("player-got-turn-kd", (player) => {
      this.kdTurn = player;
    });
    this.auth.socket.on("player-steal-question", (id) => {
      this.stealingPlayerIndex = id;
    });
    this.auth.socket.emit("get-vcnv-data", (callback: VcnvData) => {
      this.vcnvData = callback;
      this.imagePath =
        "../../../assets/picture-questions/vcnv/" +
        this.vcnvData.questions[5].picFileName;
    });
    this.auth.socket.emit("get-vedich-data", (callback: VdData) => {
      this.vdData = callback;
    });
    this.auth.socket.on("clear-turn-player-kd", () => {
      this.kdTurn = {};
    });
    this.auth.socket.emit("get-tangtoc-data", (callback: TtData) => {
      this.ttData = callback;
    });
    this.auth.socket.on("next-question", () => {
      this.kdTurn = 0;
    });
    this.auth.socket.on("update-vcnv-question", (question) => {
      this.question = question;
    });
    this.auth.socket.on("update-tangtoc-question", (question) => {
      this.question = question;
    });
    this.auth.socket.on("update-3s-timer-kd", (time, ifPlayer) => {
      if (ifPlayer == true) {
        this.threeSecTimer2 = time;
      } else {
        this.threeSecTimer1 = time;
      }
    });
    this.auth.socket.on("update-vedich-question", (question) => {
      this.question = question;
    });
    this.auth.socket.on("clear-stealing-player", () => {
      this.stealingPlayerIndex = -1;
    });
    this.auth.socket.on("update-vcnv-data", (data: VcnvData) => {
      this.vcnvData = data;
      this.imagePath =
        "../../../assets/picture-questions/vcnv/" +
        this.vcnvData.questions[5].picFileName;
    });
    this.auth.socket.on("update-vedich-data", (data) => {
      this.vdData = data;
    });
    this.auth.socket.on("update-tangtoc-data", (data: TtData) => {
      this.ttData = data;
      this.ttData.playerAnswers.sort(sortByTimestamp);
    });
    this.auth.socket.emit("get-chp-data", (data) => {
      this.chpData = data;
    });
     this.auth.socket.on('update-chp-question', (question) => {
      this.question = question;
    })
    this.auth.socket.on("update-chp-data", (data) => {
      this.chpData = data;
    });
  }

  readonly clockSeconds = signal(0);
  private readonly clockPeakSeconds = signal(0);

  readonly kdTurnPlayerIndex = signal<number | null>(null);
  readonly kdTurnTimerTenths = signal(0);
  readonly kdAnswerTimerTenths = signal(0);
  readonly stealingPlayerIndex = signal<number | null>(null);
  readonly kdTurnPlayerName = computed(() => {
    const index = this.kdTurnPlayerIndex();
    return index === null ? '' : (this.players()[index]?.name ?? '');
  });

  readonly currentKdQuestion = signal<KdQuestion | null>(null);
  readonly currentVcnvQuestion = signal<VcnvQuestion | null>(null);
  readonly currentTtQuestion = signal<TtQuestion | null>(null);
  readonly currentVdQuestion = signal<VdQuestion | null>(null);
  readonly currentChpQuestion = signal<ChpQuestion | null>(null);

  readonly vcnvRound = signal<RoundDataMap['vcnv'] | null>(null);
  readonly ttRound = signal<RoundDataMap['tt'] | null>(null);
  readonly vdRound = signal<RoundDataMap['vd'] | null>(null);
  readonly chpRound = signal<RoundDataMap['chp'] | null>(null);

  readonly vcnvObstacle = computed(() => this.vcnvRound()?.obstacle ?? null);
  readonly vcnvObstacleImage = computed(() =>
    this.media.resolve('vcnv', this.vcnvObstacle()?.imageFile),
  );

  /** Contestants who have buzzed in for the obstacle, in buzz-in order. */
  readonly obstaclePlayers = computed(() => {
    const players = this.players();
    return (this.vcnvRound()?.obstacleBuzzes ?? [])
      .map((buzz) => players[buzz.playerIndex])
      .filter((player) => !!player);
  });

  /** Highlight/turn indices fed to the main player list, per active round. */
  readonly highlightIndex = computed(() => this.vdRound()?.activePlayerIndex ?? -1);
  readonly turnIndex = computed(() => {
    switch (this.position()) {
      case 'VD':
        return this.stealingPlayerIndex() ?? -1;
      case 'KD':
        return this.kdTurnPlayerIndex() ?? -1;
      default:
        return -1;
    }
    return readableTime;
  }
  public getVcnvAnswerLength(index: number) {
    return this.vcnvData!.questions[index].answer.split(' ').join("").length;
  }
}

  constructor() {
    void this.api.getRound('vcnv').then((round) => this.vcnvRound.set(round));
    void this.api.getRound('tt').then((round) => this.ttRound.set(round));
    void this.api.getRound('vd').then((round) => this.vdRound.set(round));
    void this.api.getRound('chp').then((round) => this.chpRound.set(round));

    const unsubs = [
      this.network.on<[KdQuestion | null]>('update-kd-question', (question) =>
        this.currentKdQuestion.set(question ?? null),
      ),
      this.network.on<[VcnvQuestion | null]>('update-vcnv-question', (question) =>
        this.currentVcnvQuestion.set(question ?? null),
      ),
      this.network.on<[TtQuestion | null]>('update-tangtoc-question', (question) =>
        this.currentTtQuestion.set(question ?? null),
      ),
      this.network.on<[VdQuestion | null]>('update-vedich-question', (question) =>
        this.currentVdQuestion.set(question ?? null),
      ),
      this.network.on<[ChpQuestion | null]>('update-chp-question', (question) =>
        this.currentChpQuestion.set(question ?? null),
      ),
      this.network.on<[RoundDataMap['chp']]>('update-chp-data', (round) =>
        this.chpRound.set(round),
      ),
      this.network.on<[RoundDataMap['vcnv']]>('update-vcnv-data', (round) =>
        this.vcnvRound.set(round),
      ),
      this.network.on<[RoundDataMap['tt']]>('update-tangtoc-data', (round) =>
        this.ttRound.set(round),
      ),
      this.network.on<[RoundDataMap['vd']]>('update-vedich-data', (round) =>
        this.vdRound.set(round),
      ),
      this.network.on<[number]>('update-clock', (seconds) => {
        if (this.clockSeconds() === 0) this.clockPeakSeconds.set(seconds);
        this.clockSeconds.set(seconds);
      }),
      this.network.on<[number]>('player-got-turn-kd', (playerIndex) =>
        this.kdTurnPlayerIndex.set(playerIndex),
      ),
      this.network.on<[]>('clear-turn-player-kd', () => this.kdTurnPlayerIndex.set(null)),
      // Old code reset the turn to a bare 0 here, which broke the turn-name
      // lookup on the next render — treat it the same as clearing the turn.
      this.network.on<[]>('next-question', () => this.kdTurnPlayerIndex.set(null)),
      this.network.on<[number, boolean]>('update-3s-timer-kd', (tenths, isAnswerTimer) => {
        if (isAnswerTimer) this.kdAnswerTimerTenths.set(tenths);
        else this.kdTurnTimerTenths.set(tenths);
      }),
      this.network.on<[number]>('player-steal-question', (playerIndex) =>
        this.stealingPlayerIndex.set(playerIndex),
      ),
      this.network.on<[]>('clear-stealing-player', () => this.stealingPlayerIndex.set(null)),
    ];
    this.destroyRef.onDestroy(() => unsubs.forEach((unsub) => unsub()));
  }

  /** Displayed max for the countdown ring; falls back to the live value. */
  readonly clockMaxSeconds = computed(() => this.clockPeakSeconds() || this.clockSeconds() || 1);

  vcnvAnswerLength(answer: string): number {
    return answer.split(' ').join('').length;
  }
}
