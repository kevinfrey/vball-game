import puppeteer from 'puppeteer';
import { createClient } from '@supabase/supabase-js';
import { format, subYears } from 'date-fns';
import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Create Supabase client with environment variables
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function parseGameStats(page) {
  return await page.evaluate(() => {
    const stats = {
      homeTeam: {
        name: document.querySelector('.team-name')?.textContent.trim(),
        score: parseInt(document.querySelector('.team-score')?.textContent),
        players: []
      },
      awayTeam: {
        name: document.querySelector('.visiting-team .team-name')?.textContent.trim(),
        score: parseInt(document.querySelector('.visiting-team .team-score')?.textContent),
        players: []
      }
    };

    // Parse player stats tables
    document.querySelectorAll('.player-stats-table').forEach((table, teamIndex) => {
      const team = teamIndex === 0 ? stats.homeTeam : stats.awayTeam;
      
      table.querySelectorAll('tr:not(.header-row)').forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length < 2) return;

        const playerStats = {
          name: cells[0].textContent.trim(),
          number: cells[1].textContent.trim(),
          minutes: parseInt(cells[2]?.textContent) || 0,
          points: parseInt(cells[3]?.textContent) || 0,
          fgMade: parseInt(cells[4]?.textContent) || 0,
          fgAttempted: parseInt(cells[5]?.textContent) || 0,
          threePtMade: parseInt(cells[6]?.textContent) || 0,
          threePtAttempted: parseInt(cells[7]?.textContent) || 0,
          ftMade: parseInt(cells[8]?.textContent) || 0,
          ftAttempted: parseInt(cells[9]?.textContent) || 0,
          rebounds: parseInt(cells[10]?.textContent) || 0,
          assists: parseInt(cells[11]?.textContent) || 0,
          steals: parseInt(cells[12]?.textContent) || 0,
          blocks: parseInt(cells[13]?.textContent) || 0,
          turnovers: parseInt(cells[14]?.textContent) || 0,
          fouls: parseInt(cells[15]?.textContent) || 0
        };

        team.players.push(playerStats);
      });
    });

    return stats;
  });
}

async function getGameLinks(page) {
  return await page.evaluate(() => {
    const links = [];
    document.querySelectorAll('a[href*="boxscore"]').forEach(link => {
      links.push(link.href);
    });
    return links;
  });
}

async function saveGameData(gameData, gameDate, season) {
  try {
    // Save or get home team
    let { data: homeTeam } = await supabase
      .from('teams')
      .select()
      .eq('name', gameData.homeTeam.name)
      .single();

    if (!homeTeam) {
      const { data: newHomeTeam } = await supabase
        .from('teams')
        .insert({ name: gameData.homeTeam.name })
        .select()
        .single();
      homeTeam = newHomeTeam;
    }

    // Save or get away team
    let { data: awayTeam } = await supabase
      .from('teams')
      .select()
      .eq('name', gameData.awayTeam.name)
      .single();

    if (!awayTeam) {
      const { data: newAwayTeam } = await supabase
        .from('teams')
        .insert({ name: gameData.awayTeam.name })
        .select()
        .single();
      awayTeam = newAwayTeam;
    }

    // Save game
    const { data: game } = await supabase
      .from('games')
      .insert({
        date: gameDate,
        home_team_id: homeTeam.id,
        away_team_id: awayTeam.id,
        home_score: gameData.homeTeam.score,
        away_score: gameData.awayTeam.score,
        season: season
      })
      .select()
      .single();

    // Process players and stats for both teams
    for (const teamData of [
      { team: homeTeam, players: gameData.homeTeam.players },
      { team: awayTeam, players: gameData.awayTeam.players }
    ]) {
      for (const playerStats of teamData.players) {
        // Save or get player
        let { data: player } = await supabase
          .from('players')
          .select()
          .eq('name', playerStats.name)
          .eq('team_id', teamData.team.id)
          .single();

        if (!player) {
          const { data: newPlayer } = await supabase
            .from('players')
            .insert({
              name: playerStats.name,
              team_id: teamData.team.id,
              jersey_number: playerStats.number
            })
            .select()
            .single();
          player = newPlayer;
        }

        // Save game stats
        await supabase
          .from('game_stats')
          .insert({
            game_id: game.id,
            player_id: player.id,
            minutes_played: playerStats.minutes,
            points: playerStats.points,
            rebounds: playerStats.rebounds,
            assists: playerStats.assists,
            steals: playerStats.steals,
            blocks: playerStats.blocks,
            turnovers: playerStats.turnovers,
            fouls: playerStats.fouls,
            fg_made: playerStats.fgMade,
            fg_attempted: playerStats.fgAttempted,
            three_pt_made: playerStats.threePtMade,
            three_pt_attempted: playerStats.threePtAttempted,
            ft_made: playerStats.ftMade,
            ft_attempted: playerStats.ftAttempted
          });
      }
    }
  } catch (error) {
    console.error('Error saving game data:', error);
    throw error;
  }
}

async function scrapeGameData(url) {
  console.log('Starting scraper...');
  
  const browser = await puppeteer.launch({
    headless: "new" // Use new headless mode
  });
  
  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(60000); // Increase timeout to 60 seconds
  
  try {
    console.log('Navigating to URL:', url);
    await page.goto(url, { waitUntil: 'networkidle0' });
    console.log('Page loaded successfully');

    // Calculate date range (5 years back from today)
    const endDate = new Date();
    const startDate = subYears(endDate, 5);
    
    // For each date in range
    let currentDate = endDate;
    while (currentDate >= startDate) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      console.log(`Processing date: ${dateStr}`);
      
      // Set date in date picker
      await page.evaluate((date) => {
        const input = document.querySelector('input[type="date"]');
        if (input) {
          input.value = date;
          input.dispatchEvent(new Event('change'));
        }
      }, dateStr);
      
      await wait(2000); // Use the wait function instead of waitForTimeout

      // Get all game links for current date
      const gameLinks = await getGameLinks(page);
      console.log(`Found ${gameLinks.length} games for ${dateStr}`);
      
      // Process each game
      for (const gameLink of gameLinks) {
        try {
          console.log(`Processing game: ${gameLink}`);
          await page.goto(gameLink, { waitUntil: 'networkidle0' });
          
          const gameStats = await parseGameStats(page);
          const season = format(currentDate, 'yyyy'); // Use year as season identifier
          
          await saveGameData(gameStats, dateStr, season);
          console.log(`Successfully saved game data for ${gameLink}`);
          
          await wait(1000); // Use the wait function instead of waitForTimeout
        } catch (error) {
          console.error(`Error processing game ${gameLink}:`, error);
          continue; // Continue with next game even if one fails
        }
      }

      // Move to previous day
      currentDate = new Date(currentDate.setDate(currentDate.getDate() - 1));
    }
    
  } catch (error) {
    console.error('Error during scraping:', error);
  } finally {
    console.log('Closing browser...');
    await browser.close();
  }
}

// Main execution
const baseUrl = 'https://scoreboard.12dt.com/scoreboard/khsaa/kygbk24/?id=93225';
console.log('Starting scraper with URL:', baseUrl);
scrapeGameData(baseUrl).catch(console.error);