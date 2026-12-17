import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionStore } from '../../core/services/session.store';

/**
 * Layout открытой части: шапка с навигацией и ссылкой на вход.
 * Если пользователь уже авторизован — показываем ссылку в кабинет.
 */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <header class="site-header">
        <a class="brand" routerLink="/">
          <span class="brand__mark">✚</span>
          <span class="brand__text">Домашняя аптечка</span>
        </a>

        <nav class="site-nav">
          <a routerLink="/" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }">
            Главная
          </a>
          <a routerLink="/about" routerLinkActive="is-active">Как это работает</a>
        </nav>

        <div class="site-header__actions">
          @if (isAuthenticated()) {
            <a class="btn btn--primary" routerLink="/app/dashboard">В кабинет</a>
          } @else {
            <a class="btn btn--ghost" routerLink="/auth/login">Войти</a>
            <a class="btn btn--primary" routerLink="/auth/register">Регистрация</a>
          }
        </div>
      </header>

      <main class="site-main">
        <router-outlet />
      </main>

      <footer class="site-footer">
        <span>Домашняя аптечка — личный учёт лекарств и сроков годности</span>
        <span>Лекарства под рукой, когда они нужны</span>
      </footer>
    </div>
  `,
})
export class PublicLayoutComponent {
  private readonly session = inject(SessionStore);
  protected readonly isAuthenticated = computed(() => this.session.isAuthenticated());
}