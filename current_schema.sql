--
-- PostgreSQL database dump
--

\restrict Kffq30dtAkUxWI4u6ph0vV7t4MhbzFnn9QVgeZeoGm7zg7RT3CUsIfrY0CF1aub

-- Dumped from database version 16.14 (Homebrew)
-- Dumped by pg_dump version 16.14 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.documents (
    id integer NOT NULL,
    repo_id integer,
    filename character varying(255) NOT NULL,
    url text NOT NULL,
    file_type character varying(100),
    file_size integer,
    uploaded_at timestamp without time zone DEFAULT now(),
    user_id integer,
    is_favourite boolean DEFAULT false NOT NULL
);


--
-- Name: documents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.documents_id_seq OWNED BY public.documents.id;


--
-- Name: repoflashcards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repoflashcards (
    id bigint NOT NULL,
    repo_id bigint NOT NULL,
    folder_id bigint,
    front text NOT NULL,
    back text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_viewed boolean DEFAULT false,
    user_id bigint NOT NULL
);


--
-- Name: repoflashcards_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.repoflashcards ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.repoflashcards_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: repofolders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repofolders (
    id bigint NOT NULL,
    repo_id bigint NOT NULL,
    parent_folder_id bigint,
    foldername text NOT NULL
);


--
-- Name: repofolders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.repofolders_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repofolders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.repofolders_id_seq OWNED BY public.repofolders.id;


--
-- Name: reponotes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reponotes (
    id bigint NOT NULL,
    repo_id bigint NOT NULL,
    folder_id bigint,
    title text NOT NULL,
    content text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_viewed boolean DEFAULT false NOT NULL,
    user_id bigint NOT NULL,
    last_accessed timestamp with time zone DEFAULT now()
);


--
-- Name: reponotes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reponotes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reponotes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reponotes_id_seq OWNED BY public.reponotes.id;


--
-- Name: useranalytics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.useranalytics (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    repo_id bigint,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    ended_at timestamp with time zone,
    notes_reviewed integer,
    flashcards_reviewed integer
);


--
-- Name: useranalytics_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.useranalytics ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.useranalytics_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usergoals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usergoals (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    goal_timeframe text NOT NULL,
    goal_type text NOT NULL,
    start_time timestamp with time zone DEFAULT now() NOT NULL,
    end_time timestamp with time zone NOT NULL,
    completed boolean DEFAULT false NOT NULL,
    goal_length integer NOT NULL,
    in_streak boolean DEFAULT false NOT NULL,
    in_history boolean DEFAULT false NOT NULL,
    goal_restart boolean DEFAULT false NOT NULL,
    CONSTRAINT usergoals_check CHECK ((end_time >= start_time)),
    CONSTRAINT usergoals_goal_length_check CHECK ((goal_length > 0)),
    CONSTRAINT usergoals_goal_timeframe_check CHECK ((goal_timeframe = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'yearly'::text, 'custom'::text]))),
    CONSTRAINT usergoals_goal_type_check CHECK ((goal_type = ANY (ARRAY['study_time'::text, 'notes_to_review'::text, 'flashcards_to_review'::text])))
);


--
-- Name: usergoals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usergoals ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usergoals_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: userrepos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.userrepos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    reponame text NOT NULL,
    repodescription text,
    last_accessed_at timestamp with time zone
);


--
-- Name: userrepos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.userrepos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: userrepos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.userrepos_id_seq OWNED BY public.userrepos.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username text NOT NULL,
    email text NOT NULL,
    password_hash text,
    role text DEFAULT 'user'::text NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: userschedule; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.userschedule (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    title text NOT NULL,
    start_time timestamp with time zone DEFAULT now() NOT NULL,
    end_time timestamp with time zone NOT NULL,
    colour text,
    entended_props jsonb
);


--
-- Name: userschedule_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.userschedule ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.userschedule_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: userstats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.userstats (
    id bigint NOT NULL,
    current_streak integer DEFAULT 0,
    user_id bigint NOT NULL,
    completed_today boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_reset timestamp with time zone DEFAULT now()
);


--
-- Name: userstats_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.userstats ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.userstats_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: documents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents ALTER COLUMN id SET DEFAULT nextval('public.documents_id_seq'::regclass);


--
-- Name: repofolders id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repofolders ALTER COLUMN id SET DEFAULT nextval('public.repofolders_id_seq'::regclass);


--
-- Name: reponotes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reponotes ALTER COLUMN id SET DEFAULT nextval('public.reponotes_id_seq'::regclass);


--
-- Name: userrepos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userrepos ALTER COLUMN id SET DEFAULT nextval('public.userrepos_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (id);


--
-- Name: repoflashcards repoflashcards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repoflashcards
    ADD CONSTRAINT repoflashcards_pkey PRIMARY KEY (id);


--
-- Name: repofolders repofolders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repofolders
    ADD CONSTRAINT repofolders_pkey PRIMARY KEY (id);


--
-- Name: reponotes reponotes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reponotes
    ADD CONSTRAINT reponotes_pkey PRIMARY KEY (id);


--
-- Name: repofolders unique_folder_name; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repofolders
    ADD CONSTRAINT unique_folder_name UNIQUE NULLS NOT DISTINCT (repo_id, parent_folder_id, foldername);


--
-- Name: users unique_username; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT unique_username UNIQUE (username);


--
-- Name: useranalytics useranalytics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.useranalytics
    ADD CONSTRAINT useranalytics_pkey PRIMARY KEY (id);


--
-- Name: usergoals usergoals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usergoals
    ADD CONSTRAINT usergoals_pkey PRIMARY KEY (id);


--
-- Name: userrepos userrepos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userrepos
    ADD CONSTRAINT userrepos_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: userschedule userschedule_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userschedule
    ADD CONSTRAINT userschedule_pkey PRIMARY KEY (id);


--
-- Name: userstats userstats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userstats
    ADD CONSTRAINT userstats_pkey PRIMARY KEY (id);


--
-- Name: idx_usergoals_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usergoals_user_id ON public.usergoals USING btree (user_id);


--
-- Name: documents documents_repo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_repo_id_fkey FOREIGN KEY (repo_id) REFERENCES public.userrepos(id) ON DELETE CASCADE;


--
-- Name: documents documents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: userrepos fk_userrepos_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userrepos
    ADD CONSTRAINT fk_userrepos_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: repoflashcards repoflashcards_folder_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repoflashcards
    ADD CONSTRAINT repoflashcards_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.repofolders(id) ON DELETE CASCADE;


--
-- Name: repoflashcards repoflashcards_repo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repoflashcards
    ADD CONSTRAINT repoflashcards_repo_id_fkey FOREIGN KEY (repo_id) REFERENCES public.userrepos(id) ON DELETE CASCADE;


--
-- Name: repoflashcards repoflashcards_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repoflashcards
    ADD CONSTRAINT repoflashcards_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: repofolders repofolders_parent_folder_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repofolders
    ADD CONSTRAINT repofolders_parent_folder_id_fkey FOREIGN KEY (parent_folder_id) REFERENCES public.repofolders(id) ON DELETE CASCADE;


--
-- Name: repofolders repofolders_repo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repofolders
    ADD CONSTRAINT repofolders_repo_id_fkey FOREIGN KEY (repo_id) REFERENCES public.userrepos(id) ON DELETE CASCADE;


--
-- Name: reponotes reponotes_folder_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reponotes
    ADD CONSTRAINT reponotes_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.repofolders(id) ON DELETE CASCADE;


--
-- Name: reponotes reponotes_repo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reponotes
    ADD CONSTRAINT reponotes_repo_id_fkey FOREIGN KEY (repo_id) REFERENCES public.userrepos(id) ON DELETE CASCADE;


--
-- Name: reponotes reponotes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reponotes
    ADD CONSTRAINT reponotes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: useranalytics useranalytics_repo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.useranalytics
    ADD CONSTRAINT useranalytics_repo_id_fkey FOREIGN KEY (repo_id) REFERENCES public.userrepos(id) ON DELETE CASCADE;


--
-- Name: useranalytics useranalytics_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.useranalytics
    ADD CONSTRAINT useranalytics_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: usergoals usergoals_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usergoals
    ADD CONSTRAINT usergoals_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: userschedule userschedule_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userschedule
    ADD CONSTRAINT userschedule_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: userstats userstats_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.userstats
    ADD CONSTRAINT userstats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict Kffq30dtAkUxWI4u6ph0vV7t4MhbzFnn9QVgeZeoGm7zg7RT3CUsIfrY0CF1aub

