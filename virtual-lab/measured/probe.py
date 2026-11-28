import re,sys,time,requests
def txt(u):
    time.sleep(0.35); return requests.get(u,timeout=90).text
def suppl(gse):
    pre=gse[:-3]+"nnn"
    h=txt(f"https://ftp.ncbi.nlm.nih.gov/geo/series/{pre}/{gse}/suppl/")
    return re.findall(r'href="([^"?/][^"]*)"[^>]*>[^<]*</a>\s*([\d\-A-Za-z: ]+?)\s+([\d.]+[KMG]?)',h)
def samples(gse):
    t=txt(f"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc={gse}&targ=gsm&form=text&view=brief")
    out=[];cur=None
    for l in t.splitlines():
        if l.startswith("^SAMPLE"): cur={"gsm":l.split("=")[1].strip(),"title":"","ch":[]};out.append(cur)
        elif cur is not None and l.startswith("!Sample_title"): cur["title"]=l.split("=",1)[1].strip()
        elif cur is not None and l.startswith("!Sample_characteristics_ch1"): cur["ch"].append(l.split("=",1)[1].strip()[:55])
    return out
for g in sys.argv[1:]:
    print("\n###",g)
    try:
        print("  suppl:",[(a,s) for a,_,s in suppl(g)][:6])
        ss=samples(g); print("  n_samples:",len(ss))
        for s in ss[:int(__import__("os").environ.get("N","14"))]: print("   ",s["gsm"],"|",s["title"][:38],"|"," ; ".join(s["ch"])[:150])
    except Exception as e: print("  ERR",e)
