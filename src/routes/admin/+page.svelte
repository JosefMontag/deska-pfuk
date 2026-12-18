<script>
  let { data, form } = $props();
</script>

{#if !data.loggedIn}
  <div class="card login-card">
    <h1>Správa webu</h1>
    {#if !data.adminConfigured}
      <div class="alert warn">
        Na serveru není nastavená proměnná <code>ADMIN_TOKEN</code> (min. 6 znaků).
      </div>
    {/if}
    {#if form?.error}
      <div class="alert error">{form.error}</div>
    {/if}
    <form method="POST" action="?/login" class="login-form">
      <label for="tokenInput">Admin heslo (ADMIN_TOKEN)</label>
      <input id="tokenInput" name="token" type="password" required />
      <button type="submit" class="btn btn-primary">Přihlásit se</button>
    </form>
  </div>
{:else}
  <div class="admin-head">
    <h1>Správa návrhů</h1>
    <form method="POST" action="?/logout">
      <button type="submit" class="btn btn-sm">Odhlásit</button>
    </form>
  </div>

  {#if data.dbMissing}
    <div class="alert warn">Databáze D1 není dostupná.</div>
  {:else}
    <section class="card mode-card">
      <div>
        <strong>Režim zveřejňování (kill switch):</strong>
        {#if data.mode === 'post'}
          <span class="badge ok">Okamžité zveřejnění (post-moderace)</span>
        {:else}
          <span class="badge warn">Čeká na schválení (pre-moderace)</span>
        {/if}
        <p class="small muted" style="margin: 4px 0 0;">
          Pokud přijde vlna spamu, jedním kliknutím přepni web do ručního schvalování.
        </p>
      </div>
      <form method="POST" action="?/toggleMode">
        <input type="hidden" name="mode" value={data.mode === 'post' ? 'pre' : 'post'} />
        <button type="submit" class="btn">
          {data.mode === 'post' ? 'Přepnout na schvalování předem' : 'Přepnout na okamžité zveřejnění'}
        </button>
      </form>
    </section>

    {#if data.reports.length > 0}
      <section class="card block-section">
        <h2>Nahlášení ({data.reports.length})</h2>
        <div class="list">
          {#each data.reports as r}
            <div class="row-item">
              <div>
                <a href="/n/{r.proposal_id}"><strong>{r.proposal_id}</strong></a>:
                <span class="small">{r.proposal_text || '(smazáno)'}</span>
                {#if r.reason}
                  <div class="small muted">Důvod: {r.reason}</div>
                {/if}
              </div>
              <span class="small muted">{r.created_at}</span>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    <section class="card block-section">
      <h2>Návrhy ({data.proposals.length})</h2>
      <div class="proposals-admin">
        {#each data.proposals as p (p.id)}
          <div class="admin-row">
            <img
              src="/api/proposals/{encodeURIComponent(p.id)}/og.jpg"
              alt="OG náhled"
              width="160"
              height="84"
              loading="lazy"
              class="og-thumb"
            />
            <div class="row-main">
              <div class="row-top">
                <a href="/n/{p.id}"><strong>{p.id}</strong></a>
                <span
                  class="badge"
                  class:ok={p.status === 'published'}
                  class:warn={p.status === 'pending' || p.status === 'shadow'}
                  class:danger={p.status === 'hidden'}
                >
                  {p.status}
                </span>
                <span class="small">Podpis: <strong>{p.author_name}</strong></span>
                <span class="small muted">Reakce: {p.counts.total}</span>
                <span class="small muted">{p.created_at}</span>
              </div>
              <div class="row-text">{p.text}</div>
              {#if p.note}
                <div class="small muted">{p.note}</div>
              {/if}

              <div class="row-actions">
                {#if p.status !== 'published'}
                  <form method="POST" action="?/setStatus">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="status" value="published" />
                    <button type="submit" class="btn btn-sm">Zveřejnit</button>
                  </form>
                {/if}
                {#if p.status !== 'hidden'}
                  <form method="POST" action="?/setStatus">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="status" value="hidden" />
                    <button type="submit" class="btn btn-sm">Skrýt</button>
                  </form>
                {/if}
                {#if p.author_name !== 'Anonym'}
                  <form method="POST" action="?/anonymize">
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" class="btn btn-sm">Smazat podpis</button>
                  </form>
                {/if}
                {#if p.ip_hash}
                  <form method="POST" action="?/ban">
                    <input type="hidden" name="target_hash" value={p.ip_hash} />
                    <input type="hidden" name="target_type" value="ip" />
                    <input type="hidden" name="mode" value="block" />
                    <input type="hidden" name="hours" value="24" />
                    <button type="submit" class="btn btn-sm">Blok IP (24h)</button>
                  </form>
                {/if}
                {#if p.fp_hash}
                  <form method="POST" action="?/ban">
                    <input type="hidden" name="target_hash" value={p.fp_hash} />
                    <input type="hidden" name="target_type" value="fp" />
                    <input type="hidden" name="mode" value="shadow" />
                    <input type="hidden" name="hours" value="0" />
                    <button type="submit" class="btn btn-sm">Shadowban prohlížeče</button>
                  </form>
                {/if}
                <form method="POST" action="?/delete">
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" class="btn btn-sm btn-danger">Smazat</button>
                </form>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </section>

    {#if data.bans.length > 0}
      <section class="card block-section">
        <h2>Aktivní a minulé blokace ({data.bans.length})</h2>
        <div class="list">
          {#each data.bans as b}
            <div class="row-item">
              <div class="small">
                <span class="badge">{b.target_type}</span>
                <span class="badge">{b.mode}</span>
                <code>{b.target_hash.slice(0, 14)}…</code>
                <span class="muted">vyprší: {b.expires_at || 'nikdy'}</span>
              </div>
              <form method="POST" action="?/unban">
                <input type="hidden" name="ban_id" value={b.id} />
                <button type="submit" class="btn btn-sm">Zrušit ban</button>
              </form>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/if}
{/if}

<style>
  .login-card {
    max-width: 420px;
    margin: 30px auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .login-card h1 {
    margin: 0;
    font-size: 1.25rem;
  }

  .login-form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .login-form input {
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 0;
  }

  .admin-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
  }

  .admin-head h1,
  .login-card h1 {
    margin: 0 0 12px;
    font-family: var(--font-serif);
    font-size: 1.6rem;
    font-weight: 500;
  }

  .admin-head h1 {
    margin: 0;
  }

  .mode-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .block-section {
    margin-bottom: 16px;
  }

  .block-section h2 {
    margin: 0 0 12px;
    font-family: var(--font-serif);
    font-size: 1.2rem;
    font-weight: 500;
  }

  .proposals-admin,
  .list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .admin-row {
    display: flex;
    gap: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    align-items: flex-start;
  }

  .admin-row:first-child {
    padding-top: 0;
    border-top: none;
  }

  @media (max-width: 700px) {
    .admin-row {
      flex-direction: column;
    }
  }

  .og-thumb {
    border-radius: 0;
    border: 1px solid var(--border);
    object-fit: cover;
    background: #232528;
    flex-shrink: 0;
  }

  .row-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .row-top {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .row-text {
    font-weight: 600;
    white-space: pre-wrap;
  }

  .row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }

  .row-actions form {
    margin: 0;
  }

  .row-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    flex-wrap: wrap;
  }

  .row-item:first-child {
    padding-top: 0;
    border-top: none;
  }
</style>
