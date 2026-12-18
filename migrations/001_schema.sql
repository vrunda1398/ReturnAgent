--
-- PostgreSQL database dump
--

\restrict MVpbX9xaZDpQtccAdrr0uPWJhM3K2Ye2Rwxn0s1bi6wHJTK9NCnJeXuNi3ciCoD

-- Dumped from database version 16.16 (Debian 16.16-1.pgdg13+1)
-- Dumped by pg_dump version 16.16 (Debian 16.16-1.pgdg13+1)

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

--
-- Name: vector; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;


--
-- Name: EXTENSION vector; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION vector IS 'vector data type and ivfflat and hnsw access methods';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: mock_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mock_payments (
    refund_id bigint NOT NULL,
    amount_cents integer NOT NULL,
    payment_reference text NOT NULL,
    CONSTRAINT mock_payments_amount_cents_check CHECK ((amount_cents > 0))
);


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    id bigint NOT NULL,
    product_name text NOT NULL,
    purchased_on date,
    delivered_on date,
    paid_amount_cents integer,
    CONSTRAINT order_items_paid_amount_cents_check CHECK ((paid_amount_cents > 0))
);


--
-- Name: refunds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refunds (
    id bigint NOT NULL,
    return_id bigint NOT NULL,
    amount_cents integer NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT refunds_amount_cents_check CHECK ((amount_cents > 0)),
    CONSTRAINT refunds_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'succeeded'::text])))
);


--
-- Name: refunds_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.refunds ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.refunds_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: return_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.return_policies (
    effective_from date NOT NULL,
    return_window_days integer NOT NULL,
    policy_text text,
    CONSTRAINT return_policies_return_window_days_check CHECK ((return_window_days > 0))
);


--
-- Name: return_policy_clauses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.return_policy_clauses (
    policy_effective_from date NOT NULL,
    clause_key text NOT NULL,
    clause_text text NOT NULL,
    embedding public.vector(768)
);


--
-- Name: return_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.return_requests (
    id bigint NOT NULL,
    order_item_id bigint NOT NULL,
    reason text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT return_requests_reason_check CHECK (((char_length(TRIM(BOTH FROM reason)) >= 1) AND (char_length(TRIM(BOTH FROM reason)) <= 1000)))
);


--
-- Name: return_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.return_requests ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.return_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: mock_payments mock_payments_payment_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mock_payments
    ADD CONSTRAINT mock_payments_payment_reference_key UNIQUE (payment_reference);


--
-- Name: mock_payments mock_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mock_payments
    ADD CONSTRAINT mock_payments_pkey PRIMARY KEY (refund_id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: refunds refunds_payment_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_payment_reference_key UNIQUE (payment_reference);


--
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (id);


--
-- Name: refunds refunds_return_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_return_id_key UNIQUE (return_id);


--
-- Name: return_policies return_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_policies
    ADD CONSTRAINT return_policies_pkey PRIMARY KEY (effective_from);


--
-- Name: return_policy_clauses return_policy_clauses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_policy_clauses
    ADD CONSTRAINT return_policy_clauses_pkey PRIMARY KEY (policy_effective_from, clause_key);


--
-- Name: return_requests return_requests_order_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_requests
    ADD CONSTRAINT return_requests_order_item_id_key UNIQUE (order_item_id);


--
-- Name: return_requests return_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_requests
    ADD CONSTRAINT return_requests_pkey PRIMARY KEY (id);


--
-- Name: mock_payments mock_payments_refund_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mock_payments
    ADD CONSTRAINT mock_payments_refund_id_fkey FOREIGN KEY (refund_id) REFERENCES public.refunds(id);


--
-- Name: refunds refunds_return_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_return_id_fkey FOREIGN KEY (return_id) REFERENCES public.return_requests(id);


--
-- Name: return_policy_clauses return_policy_clauses_policy_effective_from_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_policy_clauses
    ADD CONSTRAINT return_policy_clauses_policy_effective_from_fkey FOREIGN KEY (policy_effective_from) REFERENCES public.return_policies(effective_from);


--
-- Name: return_requests return_requests_order_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_requests
    ADD CONSTRAINT return_requests_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES public.order_items(id);


--
-- PostgreSQL database dump complete
--

\unrestrict MVpbX9xaZDpQtccAdrr0uPWJhM3K2Ye2Rwxn0s1bi6wHJTK9NCnJeXuNi3ciCoD

