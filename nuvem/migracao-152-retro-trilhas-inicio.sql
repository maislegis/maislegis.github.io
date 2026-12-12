-- Migração 152 (12/12/2026): segundo em que a trilha começa na retrospectiva e no vídeo de cada deputado.
-- A prévia da Apple Music tem 30 s fixos e às vezes abre com a introdução; o administrador ouve no player da janela
-- da música (🎵) e marca o ponto de início (0 a 29 s). Uma coluna inteira em ~40 linhas: tamanho desprezível.
alter table public.retro_trilhas add column if not exists inicio smallint not null default 0;
alter table public.retro_trilhas drop constraint if exists retro_trilhas_inicio_faixa;
alter table public.retro_trilhas add constraint retro_trilhas_inicio_faixa check (inicio between 0 and 29);
