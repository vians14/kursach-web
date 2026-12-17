import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

/** Layout модуля авторизации: центрированная карточка с формой */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="auth-shell">
      <aside class="auth-aside">
        <a class="brand" routerLink="/">
          <span class="brand__mark">✚</span>
          <span class="brand__text">Домашняя аптечка</span>
        </a>

        <ul class="auth-aside__list">
          <li>Все лекарства записаны и разложены по категориям</li>
          <li>Просроченное видно сразу — не нужно перебирать упаковки</li>
          <li>Напоминание подскажет, когда пора принять лекарство</li>
          <li>Список покупок для аптеки собирается сам</li>
        </ul>

        <p class="auth-aside__hint">
          Демо-аккаунт для знакомства:<br />
          <code>demo&#64;medkit.ru</code> / <code>demo123</code>
        </p>
      </aside>

      <main class="auth-main">
        <div class="auth-card">
          <router-outlet />
        </div>
        <a class="auth-back" routerLink="/">← На главную</a>
      </main>
    </div>
  `,
})
export class AuthLayoutComponent {}