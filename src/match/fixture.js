  // Yellow and red cards beside a team, the count inside; nothing until the first card.
  function cardsHtml(k){
    const y = score['y' + k] || 0, r = score['r' + k] || 0;
    if (!y && !r) return '';
    return '<span class="tcards" aria-label="' + y + ' yellow, ' + r + ' red">' + (y ? '<i class="yc">' + y + '</i>' : '') + (r ? '<i class="rc">' + r + '</i>' : '') + '</span>';
  }
  function giveCard(kind, k){ score[kind + k] = (score[kind + k] || 0) + 1; goalLog.push(kind + k); saveScore(); }
  function renderFixture(){
    showReport();
    $('md-home').innerHTML=esc(score.home)+cardsHtml('h');
    $('md-away').innerHTML=cardsHtml('a')+esc(score.away);
    for(const side of ['home','away']){
      const field=$('quick-'+side);
      if(document.activeElement!==field)field.value=score[side]===(side==='home'?'Home':'Away')?'':score[side];
    }
    $('mv-score').textContent=score.home+'  '+score.h+' – '+score.a+'  '+score.away;
    $('md-score').textContent=score.h+' – '+score.a;
  }
  renderFixture();
