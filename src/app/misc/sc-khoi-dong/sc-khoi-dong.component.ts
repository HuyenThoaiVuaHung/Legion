import { Component, OnInit } from "@angular/core";
import { io, Socket } from "socket.io-client";
import { AuthService } from "src/app/services/auth.service";
import { KdData, KdQuestion } from "src/app/services/types/game";
import { environment } from "src/environments/environment";

/**
 * KD (Khởi động) broadcast overlay: current question, turn indicator and
 * countdown, driven entirely by realtime pushes from the MC/admin screens.
 */
@Component({
  selector: 'app-sc-khoi-dong',
  templateUrl: './sc-khoi-dong.component.html',
  styleUrl: './sc-khoi-dong.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass],
})
export class ScKhoiDongComponent implements OnInit {
  constructor(public auth: AuthService) {}
  currentQuestion: KdQuestion | undefined;
  kdData: KdData = {
    gamemode: "M",
    currentSingleplayerPlayer: 0,
  } as KdData;
  time = 0;
  currentMaxQuestionNo = 0;
  gamemode = "";
  currentQuestionNo: number = 0;

  readonly currentQuestion = signal<KdQuestion | null>(null);
  readonly questionNumber = signal(0);
  readonly maxQuestionCount = signal(0);
  readonly turnPlayerIndex = signal<number | null>(null);
  readonly clockSeconds = signal(0);
  /** Tenths of a second left on the "get the turn" / "answer" buzzer windows. */
  readonly turnTimerTenths = signal(0);
  readonly answerTimerTenths = signal(0);

    this.auth.socket.on("update-kd-question", (question) => {
      if (question != undefined) {
        this.currentQuestion = question;
      } else {
        this.currentQuestion = undefined;
      }
    });
    this.auth.socket.on("update-kd-data", (kdData) => {
      if (kdData != undefined) {
        this.kdData = kdData;
      } else {
        this.kdData = {
          gamemode: "M",
          currentSingleplayerPlayer: 0,
        } as KdData;
      }
    });
    this.auth.socket.on("update-number-question-kd", (max, curr) => {
      this.currentMaxQuestionNo = max;
      this.currentQuestionNo = curr;
    });
    this.auth.socket.on("player-got-turn-kd", (player) => {
      if (player != undefined) {
        this.playerGotTurn = player;
      }
    });
    this.auth.socket.on("clear-turn-player-kd", () => {
      this.playerGotTurn = {};
    });
    this.auth.socket.on("update-clock", (time) => {
      this.time = time;
    });
    this.auth.socket.on("update-3s-timer-kd", (time, ifPlayer) => {
      if (ifPlayer == true) {
        this.threeSecTimers[1] = time;
      } else {
        this.threeSecTimers[0] = time;
      }
    });
    this.auth.socket.on("update-kd-gamemode", (gamemode) => {
      this.gamemode = gamemode;
      this.currentMaxQuestionNo = this.currentQuestionNo = 0;
    });
    this.auth.socket.emit("get-kd-gamemode", (callback) => {
      this.gamemode = callback;
    });
  }
}
